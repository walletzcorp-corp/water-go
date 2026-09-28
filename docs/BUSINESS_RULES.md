# Regras de negócio — WaterGo V1

## Perfis e permissões (RBAC)

| Ação | ADMIN | CLIENTE | FORNECEDOR | MOTORISTA |
|---|:---:|:---:|:---:|:---:|
| Criar pedido | – | ✔ | – | – |
| Enviar/atualizar/retirar cotação | – | – | ✔ | – |
| Selecionar cotação | – | ✔ (dono) | – | – |
| Confirmar pedido | – | – | ✔ (selecionado) | – |
| Cadastrar motorista/caminhão | – | – | ✔ | – |
| Atribuir motorista+caminhão à entrega | – | – | ✔ (dono) | – |
| Alterar status da entrega | – | – | – | ✔ (dono) |
| Registrar GPS | – | – | – | ✔ (dono, só em EM_DESLOCAMENTO) |
| Ver frota ativa / Central de Operações | ✔ | – | ✔ (só própria empresa) | – |
| Ver posição/histórico/ETA de uma entrega | ✔ | ✔ (dono do pedido) | ✔ (dono) | ✔ (dono) |
| Upload de foto/assinatura/ocorrência | – | – | – | ✔ (dono) |
| Avaliar entrega | – | ✔ (dono) | – | – |
| Cadastrar fornecedor | ✔ | – | – | – |
| Ativar/desativar usuário | ✔ | – | – | – |
| Ver dashboards/financeiro/auditoria | ✔ | parcial (próprio) | parcial (próprio) | – |

## Pedido

Campos: `clienteId`, `enderecoId`, `tipoAgua` (`POTAVEL` \| `PISCINA`), `quantidadeLitros`, `dataEntrega`, `observacoes?`, `status`, `fornecedorSelecionadoId?`, `cotacaoSelecionadaId?`, `valor?`.

Status (enum, nunca string solta no código): `ABERTO → COTACAO_SELECIONADA → CONFIRMADO → EM_ENTREGA → CONCLUIDO`, com `CANCELADO` possível a partir de `ABERTO`.

- Um pedido `ABERTO` fica visível para **todos os fornecedores** (oportunidade aberta).
- Cliente só pode cancelar enquanto `ABERTO`.

## Cotação

- Um fornecedor tem no máximo **uma cotação ativa por pedido**; reenviar atualiza a existente (`ATUALIZADA`) se ela não estiver `RETIRADA`/`RECUSADA`, ou cria uma nova.
- Só é possível cotar/atualizar/retirar enquanto o pedido está `ABERTO`.
- **Seleção é atômica**: o pedido só transiciona de `ABERTO` para `COTACAO_SELECIONADA` se, no momento exato do `findOneAndUpdate`, ainda estiver `ABERTO`. Duas seleções concorrentes nunca resultam em dois vencedores — a segunda recebe `409 Conflict`. Coberto por teste de integração com `Promise.allSettled`.
- Ao selecionar, todas as demais cotações do pedido são marcadas `RECUSADA` automaticamente e o fornecedor selecionado é notificado (central interna + Socket.IO).

## Entrega — state machine

Estados: `AGUARDANDO → ACEITO → EM_DESLOCAMENTO → CHEGUEI → DESCARREGANDO → ENTREGUE → FINALIZADO`, com `RECUSADO`/`CANCELADO` como saídas antecipadas.

Tabela de transições válidas (única fonte de verdade: `packages/contracts/src/entrega-state-machine.ts`, aplicada por `EntregaStateMachineService` no backend):

```
AGUARDANDO      → ACEITO, RECUSADO, CANCELADO
ACEITO          → EM_DESLOCAMENTO, CANCELADO
EM_DESLOCAMENTO → CHEGUEI, CANCELADO
CHEGUEI         → DESCARREGANDO, CANCELADO
DESCARREGANDO   → ENTREGUE, CANCELADO
ENTREGUE        → FINALIZADO
FINALIZADO      → (nenhuma)
RECUSADO        → (nenhuma)
CANCELADO       → (nenhuma)
```

Regras adicionais aplicadas pelo backend (nunca confiadas ao app):

- Toda transição usa `findOneAndUpdate({ _id, status: atual }, ...)` — se o status já mudou por outra operação concorrente, a chamada falha com `409` em vez de sobrescrever silenciosamente.
- `CHEGUEI` exige `latitude`/`longitude` no corpo da requisição; o backend registra `chegadaEm` automaticamente e loga um alerta (não bloqueia) se a distância até o endereço cadastrado ultrapassar 1 km.
- `FINALIZADO` **exige** que já exista uma assinatura registrada para a entrega — sem isso, `409 Conflict`.
- Ao entrar em `RECUSADO`/`CANCELADO`/`FINALIZADO`, o caminhão volta automaticamente para `DISPONIVEL`.
- Ao `FINALIZADO`, o pedido correspondente é marcado `CONCLUIDO` e o cliente recebe notificação.

## Caminhão

Status: `DISPONIVEL → EM_ENTREGA → DISPONIVEL` (ciclo normal), `MANUTENCAO`/`INATIVO` administrados manualmente pelo fornecedor. Um caminhão só pode ser atribuído a uma entrega se estiver `DISPONIVEL`.

## GPS / Rastreamento

- O app do motorista só envia localização enquanto a entrega está `EM_DESLOCAMENTO` (verificado também no backend — pontos fora desse estado são descartados, `persisted: false`).
- Frequência adaptativa no app: mais frequente enquanto o motorista está em movimento (`TRACKING_INTERVAL_MOVING_MS`), reduzida quando parado (`TRACKING_INTERVAL_IDLE_MS`), com base na velocidade reportada pelo GPS.
- Toda leitura passa por validação antes do envio (latitude/longitude dentro do intervalo válido, accuracy/speed não-negativos, timestamp plausível) — leituras inválidas nunca chegam ao backend.
- Fila offline no app (tamanho limitado, `TRACKING_OFFLINE_QUEUE_MAX`): se o envio falhar (sem rede), o ponto é enfileirado e reenviado em ordem assim que a conexão volta, nunca descartado silenciosamente nem reordenado.
- Tracking em segundo plano é obrigatório: o app continua reportando posição com o app minimizado ou com o Waze/Google Maps em primeiro plano, via tarefa nativa registrada (`expo-task-manager`) — ver `docs/TEST_REPORT.md` para o status de validação em dispositivo real.
- Throttle de persistência: o backend só grava uma nova amostra no **histórico** (MongoDB) se passaram pelo menos `GPS_MIN_INTERVAL_MS` (8s) desde a última amostra daquela entrega — evita gravação excessiva mesmo com um cliente mal-comportado. A **posição corrente** (Redis, usada pela Central de Operações e pelo app cliente) é sempre atualizada, sem esse throttle.
- Toda amostra recebida é retransmitida via Socket.IO às rooms `entrega:<id>`, `pedido:<id>`, `fornecedor:<id>` e `admin:operations`, independentemente de ter sido persistida no histórico — o tempo real da UI não fica limitado pelo throttle de escrita.
- Leitura de posição/histórico/ETA de uma entrega exige posse do recurso pelo usuário autenticado, não apenas o papel (`ADMIN` sempre; `FORNECEDOR` só da própria empresa; `CLIENTE` só do próprio pedido; `MOTORISTA` só da própria entrega) — nunca confia no ID da URL sem validar o contexto do usuário autenticado.
- ETA/distância restante são estimados por um provedor de rotas (real via OSRM quando configurado, ou uma estimativa de linha reta como fallback sempre disponível) — nunca inventados quando a rota real não pode ser calculada, e o tracking em si nunca depende desse serviço estar disponível.

## Fotos, assinatura, ocorrências

- Fotos: tipos `ANTES`, `DEPOIS`, `OCORRENCIA`; upload real (multipart), validação de MIME (`image/jpeg`, `image/png`, `image/webp`) e tamanho máximo (8MB).
- Assinatura: uma por entrega (índice único em `entregaId`); imagem PNG em base64 decodificada e salva via `StorageProvider`; guarda nome do cliente, IP da requisição e geolocalização quando disponível.
- Ocorrência: tipos fixos (`CLIENTE_AUSENTE`, `ENDERECO_INCORRETO`, `SEM_ACESSO`, `RESERVATORIO_CHEIO`, `PANE_MECANICA`, `OUTRO`); descrição, foto e GPS opcionais; fornecedor é notificado a cada ocorrência registrada.

## Comprovante

Gerado sob demanda (`GET /entregas/:id/comprovante`) **somente após `FINALIZADO`**. Agrega: número da entrega, pedido, cliente, endereço, fornecedor, motorista, caminhão/placa, horário de chegada e de conclusão, todas as fotos, a assinatura e as ocorrências registradas.

## Pagamentos

Pagamento é sempre associado a um pedido com `valor` definido (isto é, após cotação selecionada). Sem gateway configurado (`MERCADOPAGO_ACCESS_TOKEN`), todo pagamento criado recebe status `INDISPONIVEL` com motivo explícito — a UI nunca afirma que um pagamento foi processado sem que isso tenha realmente acontecido no gateway.

## Auditoria

Eventos sempre registrados (usuário, ação, entidade, `entityId`, data/hora, metadata sanitizada — nunca senha/token): login, falha de login, criação de pedido/cotação, seleção de cotação, confirmação de pedido, atribuição de motorista/caminhão à entrega, toda transição de status de entrega, ativação/desativação de usuário, criação de fornecedor/motorista/caminhão.

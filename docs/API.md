# API — WaterGo V1

Documentação interativa completa (Swagger/OpenAPI) em **`/api/docs`** com o servidor rodando. Todas as rotas têm prefixo **`/api/v1`**. Autenticação via header `Authorization: Bearer <accessToken>`, exceto as marcadas como públicas.

## Auth

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| POST | `/auth/register` | pública | cria conta de cliente |
| POST | `/auth/login` | pública (rate limited) | retorna `{ accessToken, refreshToken }` |
| POST | `/auth/refresh` | pública | rotaciona o refresh token |
| POST | `/auth/logout` | autenticado | revoga o refresh token atual |
| GET | `/auth/me` | autenticado | dados do usuário logado |

## Usuários / perfis

| Método | Rota | Roles | Descrição |
|---|---|---|---|
| GET | `/users` | ADMIN | lista todos os usuários |
| PATCH | `/users/:id/ativar` \| `/desativar` | ADMIN | controla conta ativa/inativa |
| PATCH | `/users/me/device-token` | qualquer | registra token de push |
| GET | `/clientes` | ADMIN | lista clientes |
| GET | `/clientes/me` | CLIENTE | perfil do cliente logado |
| POST | `/fornecedores` | ADMIN | cadastra fornecedor (empresa + login) |
| GET | `/fornecedores` | ADMIN | lista fornecedores |
| GET | `/fornecedores/me` | FORNECEDOR | perfil da empresa logada |
| POST | `/motoristas` | FORNECEDOR | cadastra motorista da própria empresa |
| GET | `/motoristas` | FORNECEDOR, ADMIN | lista (escopo por empresa ou global) |
| GET | `/motoristas/me` | MOTORISTA | perfil do motorista logado |

## Caminhões

| Método | Rota | Roles |
|---|---|---|
| POST | `/caminhoes` | FORNECEDOR |
| GET | `/caminhoes` | FORNECEDOR, ADMIN |
| PATCH | `/caminhoes/:id/status` | FORNECEDOR (dono) |
| PATCH | `/caminhoes/:id/motorista` | FORNECEDOR (dono) |

## Endereços

| Método | Rota | Roles |
|---|---|---|
| POST / GET / DELETE | `/enderecos` (`/:id` no delete) | CLIENTE |

## Pedidos

| Método | Rota | Roles | Descrição |
|---|---|---|---|
| POST | `/pedidos` | CLIENTE | cria pedido (`ABERTO`) |
| GET | `/pedidos` | CLIENTE\|FORNECEDOR\|ADMIN | escopo: próprios / abertos / todos |
| GET | `/pedidos/meus-atendimentos` | FORNECEDOR | pedidos onde a cotação foi selecionada |
| GET | `/pedidos/:id` | CLIENTE\|FORNECEDOR\|ADMIN | detalhe |
| POST | `/pedidos/:id/cancelar` | CLIENTE (dono) | só se `ABERTO` |
| POST | `/pedidos/:id/confirmar` | FORNECEDOR (selecionado) | `COTACAO_SELECIONADA → CONFIRMADO` |

## Cotações

| Método | Rota | Roles |
|---|---|---|
| POST | `/pedidos/:pedidoId/cotacoes` | FORNECEDOR |
| GET | `/pedidos/:pedidoId/cotacoes` | CLIENTE\|FORNECEDOR\|ADMIN |
| GET | `/cotacoes/minhas` | FORNECEDOR |
| PATCH | `/cotacoes/:id` | FORNECEDOR (dono) |
| DELETE | `/cotacoes/:id` | FORNECEDOR (dono) — retira |
| POST | `/pedidos/:pedidoId/cotacoes/:cotacaoId/selecionar` | CLIENTE (dono) |

## Entregas

| Método | Rota | Roles |
|---|---|---|
| POST | `/pedidos/:pedidoId/entregas` | FORNECEDOR (dono) — atribui motorista+caminhão |
| GET | `/pedidos/:pedidoId/entrega` | CLIENTE\|FORNECEDOR\|ADMIN |
| GET | `/entregas/minhas` | MOTORISTA |
| GET | `/entregas/fornecedor` | FORNECEDOR |
| GET | `/entregas` | ADMIN |
| GET | `/entregas/:id` | CLIENTE\|FORNECEDOR\|MOTORISTA\|ADMIN |
| GET | `/entregas/:id/endereco` | CLIENTE\|FORNECEDOR\|MOTORISTA\|ADMIN |
| GET | `/entregas/:id/resumo` | CLIENTE\|FORNECEDOR\|MOTORISTA\|ADMIN — nome do motorista + placa/modelo, disponível em qualquer status (diferente do comprovante) |
| PATCH | `/entregas/:id/status` | MOTORISTA (dono) — única forma de mudar status |
| GET | `/entregas/:id/comprovante` | CLIENTE\|FORNECEDOR\|MOTORISTA\|ADMIN — só após `FINALIZADO` |

Todos os endpoints de leitura de `entregas`/`rastreamento`/`tracking` acima validam **posse** do recurso pelo usuário autenticado (não só o papel/role) — ver `assertLeituraAutorizada` em `docs/DECISIONS.md`.

## Rastreamento / fotos / assinatura / ocorrências

| Método | Rota | Roles |
|---|---|---|
| POST / GET | `/entregas/:id/rastreamento` | MOTORISTA (post) / todos (get, dono) |
| GET | `/entregas/:id/rastreamento/ultima` | todos (get, dono) |
| POST (multipart) / GET | `/entregas/:id/fotos` | MOTORISTA (post) / todos (get) |
| POST / GET | `/entregas/:id/assinatura` | MOTORISTA (post) / todos (get) |
| POST (multipart) / GET | `/entregas/:id/ocorrencias` | MOTORISTA (post) / todos (get) |

## Tracking / frota em tempo real

| Método | Rota | Roles | Descrição |
|---|---|---|---|
| POST | `/tracking/location` | MOTORISTA | registra um ponto de GPS (alias de `/entregas/:id/rastreamento`, payload completo: accuracy/altitude/speed/heading) |
| POST | `/tracking/start` \| `/tracking/stop` | MOTORISTA (dono) | marca início/fim explícito do tracking da entrega |
| GET | `/tracking/drivers` | ADMIN, FORNECEDOR | frota ativa (posição corrente via Redis) — escopo por empresa para FORNECEDOR |
| GET | `/tracking/drivers/:id` | ADMIN, FORNECEDOR | detalhe de um motorista ativo |
| GET | `/tracking/drivers/:id/eta` | ADMIN, FORNECEDOR, CLIENTE (dono) | estimativa de chegada (`RoutingProvider`) |
| GET | `/tracking/deliveries/:id/current` | CLIENTE\|FORNECEDOR\|MOTORISTA\|ADMIN (dono) | última posição registrada (Mongo) |
| GET | `/tracking/deliveries/:id/history` | CLIENTE\|FORNECEDOR\|MOTORISTA\|ADMIN (dono) | trajetória completa registrada |

## Pagamentos, avaliações, notificações

| Método | Rota | Roles |
|---|---|---|
| POST / GET | `/pedidos/:pedidoId/pagamento` | CLIENTE (post) / CLIENTE,ADMIN (get) |
| POST / GET | `/entregas/:id/avaliacao` | CLIENTE |
| GET | `/fornecedores/:id/avaliacoes` | qualquer autenticado |
| GET | `/notificacoes` | qualquer autenticado |
| GET | `/notificacoes/nao-lidas/count` | qualquer autenticado |
| PATCH | `/notificacoes/:id/lida` | qualquer autenticado |

## Dashboards / financeiro / auditoria / health

| Método | Rota | Roles |
|---|---|---|
| GET | `/dashboard/admin` | ADMIN |
| GET | `/dashboard/fornecedor` | FORNECEDOR |
| GET | `/financeiro/admin` | ADMIN |
| GET | `/financeiro/fornecedor` | FORNECEDOR |
| GET | `/audit` | ADMIN |
| GET | `/health` | pública |

## Socket.IO

Conectar com `auth: { token: accessToken }`. Eventos emitidos pelo servidor: `pedido.criado`, `cotacao.criada`, `cotacao.selecionada`, `entrega.criada`, `entrega.status`, `motorista.location`, `entrega.finalizada`, `notificacao.nova`, e os eventos de tracking `driver.location.updated`, `driver.online`, `driver.offline`, `driver.tracking.started`, `driver.tracking.stopped` (estes últimos também replicados para `admin:operations`). Eventos que o cliente pode emitir: `pedido.subscribe` / `entrega.subscribe` (entram na room correspondente, sujeito a checagem de posse — ver `docs/DECISIONS.md`). Toda conexão com role `ADMIN` entra automaticamente na room `admin:operations`.

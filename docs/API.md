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
| PATCH | `/entregas/:id/status` | MOTORISTA (dono) — única forma de mudar status |
| GET | `/entregas/:id/comprovante` | CLIENTE\|FORNECEDOR\|MOTORISTA\|ADMIN — só após `FINALIZADO` |

## Rastreamento / fotos / assinatura / ocorrências

| Método | Rota | Roles |
|---|---|---|
| POST / GET | `/entregas/:id/rastreamento` | MOTORISTA (post) / todos (get) |
| GET | `/entregas/:id/rastreamento/ultima` | todos |
| POST (multipart) / GET | `/entregas/:id/fotos` | MOTORISTA (post) / todos (get) |
| POST / GET | `/entregas/:id/assinatura` | MOTORISTA (post) / todos (get) |
| POST (multipart) / GET | `/entregas/:id/ocorrencias` | MOTORISTA (post) / todos (get) |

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

Conectar com `auth: { token: accessToken }`. Eventos emitidos pelo servidor: `pedido.criado`, `cotacao.criada`, `cotacao.selecionada`, `entrega.criada`, `entrega.status`, `motorista.location`, `entrega.finalizada`, `notificacao.nova`. Eventos que o cliente pode emitir: `pedido.subscribe` / `entrega.subscribe` (entram na room correspondente).

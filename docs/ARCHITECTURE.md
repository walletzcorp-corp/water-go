# Arquitetura — WaterGo V1

## Visão geral

Monólito modular em monorepo pnpm. Cada bounded context é um módulo NestJS isolado, comunicando-se por injeção de serviços (nunca por acesso direto a schema de outro módulo, exceto casos documentados em `DECISIONS.md`). Isso permite extrair qualquer módulo para um serviço próprio no futuro sem reescrever regra de negócio: bastaria trocar a chamada de serviço local por uma chamada de rede/fila.

```
watergo/
├── apps/
│   ├── api/        # NestJS — API REST + Socket.IO + workers
│   ├── web/         # React + Vite — painéis cliente / fornecedor / admin (+ Central de Operações)
│   ├── driver/       # Expo (React Native) — app do motorista (tracking + navegação)
│   └── mobile/       # Expo (React Native) — app do cliente
├── packages/
│   ├── contracts/    # Enums, tipos de DTO, state machine de entrega, eventos de socket
│   ├── config/       # Constantes compartilhadas (paginação, upload, GPS throttle/intervalos)
│   ├── validation/   # Schemas Zod compartilhados entre web e driver
│   └── mobile-ui/    # Componentes/tema compartilhados entre apps/mobile e apps/driver
└── docker-compose.yml # MongoDB, Redis, RabbitMQ
```

`packages/contracts` é a fonte única de verdade dos enums de status e da tabela de transições de entrega — importada tanto pelo backend (que a aplica) quanto pelos frontends (que só a consultam para UI).

## Backend (`apps/api`)

### Camadas por módulo

```
modules/<dominio>/
├── schemas/<entidade>.schema.ts   # Mongoose @Schema
├── dto/                           # class-validator DTOs de entrada
├── domain/                        # regra de negócio pura (ex.: state machine)
├── <dominio>.service.ts           # regra de aplicação + acesso a dados
├── <dominio>.controller.ts        # HTTP + guards + RBAC
└── <dominio>.module.ts
```

### Módulos e responsabilidade

| Módulo | Responsabilidade |
|---|---|
| `auth` | login, refresh (rotação), logout, `/auth/me` |
| `users` | conta (email, senha, role, status) — base de todos os perfis |
| `clientes`, `fornecedores`, `motoristas` | perfis específicos, 1:1 com `users` |
| `caminhoes` | frota do fornecedor |
| `enderecos` | endereços de entrega do cliente |
| `pedidos` | ciclo de vida do pedido, transição atômica de seleção de cotação |
| `cotacoes` | envio/atualização/retirada/seleção de cotação |
| `entregas` | **state machine** de status, atribuição de motorista/caminhão, comprovante, dispara `TrackingService.iniciar/parar` |
| `rastreamento` | pontos de GPS (histórico Mongo amostrado), throttle, broadcast Socket.IO, escreve posição corrente no Redis |
| `tracking` | posição corrente da frota (Redis), start/stop de tracking, ETA (`RoutingProvider`), endpoints consumidos pela Central de Operações e pelo app cliente |
| `realtime` | `RealtimeGateway` (Socket.IO): autenticação, rooms, autorização de subscrição por posse |
| `routing` | abstração de roteamento (`RoutingProvider`: OSRM real ou fallback straight-line) para ETA/distância |
| `redis` | cliente ioredis resiliente (nunca propaga erro) + `RedisService` (posição corrente da frota, TTL) |
| `fotos`, `assinaturas`, `ocorrencias` | evidências da entrega (upload real via `StorageProvider`) |
| `pagamentos` | domínio agnóstico de gateway (`PaymentProvider`) |
| `notificacoes` | central interna + fila BullMQ + adapter de push Firebase |
| `avaliacoes` | nota do cliente por entrega finalizada |
| `dashboard`, `financeiro` | agregações para os painéis |
| `audit` | trilha de auditoria de ações críticas |
| `health` | liveness/readiness |

### Tempo real

`RealtimeGateway` (Socket.IO) autentica a conexão pelo JWT enviado em `auth.token` e distribui os clientes em rooms:

- `usuario:<userId>` — notificações pessoais
- `fornecedor:<fornecedorId>` — eventos da empresa
- `fornecedores` — broadcast de novas oportunidades de pedido
- `pedido:<pedidoId>` / `entrega:<entregaId>` — assinatura sob demanda pelo cliente (`pedido.subscribe` / `entrega.subscribe`), **autorizada por posse** (cliente só assina pedido/entrega próprios; fornecedor só da própria empresa; motorista só da própria entrega) — nunca confia no ID enviado pelo frontend sem validar contexto do usuário
- `admin:operations` — entrada automática para qualquer conexão com role `ADMIN`, alimenta a Central de Operações

A localização do motorista (`driver.location.updated`/`motorista.location`) só é emitida para as rooms `entrega:<id>`, `pedido:<id>`, `fornecedor:<id>` da entrega em questão e `admin:operations` — nunca em broadcast geral — e só quando a entrega está `EM_DESLOCAMENTO`. Outros eventos de tracking (`driver.tracking.started/stopped`, `driver.online/offline`) seguem a mesma segmentação por room.

### Rastreamento em tempo real e Central de Operações

Fluxo de dados (independente do Waze/Google Maps, que servem só como navegação — ver `docs/DECISIONS.md`):

```
App motorista (expo-location) ──POST /tracking/location──▶ API
                                                              ├─▶ Redis (posição corrente, TTL) ──▶ GET /tracking/drivers[/:id] (Central de Operações, painel fornecedor)
                                                              ├─▶ MongoDB (histórico amostrado, rastreamento_pontos) ──▶ GET /tracking/deliveries/:id/history
                                                              └─▶ Socket.IO (rooms entrega/pedido/fornecedor/admin:operations) ──▶ atualização ao vivo sem refresh
```

A Central de Operações (`apps/web`, `/admin/operacoes`) e o app cliente nunca fazem *polling* de REST em intervalo curto para acompanhar a frota: o snapshot inicial vem de `GET /tracking/drivers` (ou `/tracking/deliveries/:id/current`), e toda atualização subsequente chega via Socket.IO. ETA/distância vêm de `GET /tracking/drivers/:id/eta`, calculado por um `RoutingProvider` (ver `docs/DECISIONS.md`).

### Infra assíncrona

- **RabbitMQ**: barramento de eventos de domínio (exchange topic `watergo.events`), publicado de forma *fire-and-forget*.
- **BullMQ**: fila `notifications`, job `push-dispatch`, processado por `NotificacoesProcessor`, que chama o `PushAdapter` (Firebase) só se configurado.
- **Mongoose**: cada schema usa `baseSchemaOptions` (timestamps automáticos + `toJSON` que expõe `id` em vez de `_id`).

### Segurança

Helmet, CORS configurável por `CORS_ORIGINS`, `ThrottlerGuard` global (mais restritivo em `/auth/login`), `ValidationPipe` global (`whitelist` + `forbidNonWhitelisted` + `transform`), filtro global de exceções que nunca vaza stack trace ao cliente, upload limitado por tamanho e MIME, RBAC (`RolesGuard`) em todo endpoint sensível.

## Web (`apps/web`)

React + Vite + React Router + TanStack Query (cache e refetch) + React Hook Form + Zod. Um único app com três áreas protegidas por role (`/cliente`, `/fornecedor`, `/admin`), cada uma com seu próprio `DashboardLayout` (sidebar) e conjunto de páginas. `AuthProvider` guarda o usuário logado e conecta o socket; `ProtectedRoute` bloqueia por role. Mapas operacionais usam Leaflet + OpenStreetMap.

**Central de Operações** (`/admin/operacoes`, `CentralOperacoesPage.tsx`): KPIs (online/em rota/descarregando/total ativos), lista de motoristas com filtro, mapa Leaflet com um marcador por motorista ativo, painel de detalhe ao selecionar (motorista, veículo, cliente/pedido, velocidade, última atualização). Snapshot via `useTrackingDrivers()` (REST), atualizações ao vivo via listeners de `driver.location.updated`/`driver.tracking.started`/`stopped` no socket — sem necessidade de refresh manual.

## App motorista (`apps/driver`)

Expo + Expo Router (rotas por arquivo) + TypeScript. `AuthProvider` usa `expo-secure-store` para os tokens (nunca `AsyncStorage` puro, que não é criptografado). `useLocationTracking` liga o `expo-location.watchPositionAsync` **somente** enquanto a entrega está `EM_DESLOCAMENTO`, com frequência adaptativa (mais frequente em movimento, reduzida parado — `TRACKING_INTERVAL_MOVING_MS`/`TRACKING_INTERVAL_IDLE_MS`), filtro de leituras inválidas e fila offline limitada com reenvio ordenado ao reconectar, enviando cada ponto para `POST /tracking/location`. Em paralelo, `background-location-task.ts` registra uma tarefa `expo-task-manager` (definida em escopo de módulo) que mantém o envio de posição mesmo com o app minimizado ou com Waze/Google Maps aberto por cima, via `Location.startLocationUpdatesAsync` + foreground service (Android)/`UIBackgroundModes: location` (iOS) — ver `docs/TEST_REPORT.md` para o status real de validação em dispositivo. Fotos e assinatura usam câmera real do dispositivo. Navegação externa abre Google Maps/Waze via deep link (nunca um motor de rotas próprio).

## App cliente (`apps/mobile`)

Expo + Expo Router, mesma stack/convenções do app motorista (compartilha `packages/mobile-ui`). Tela de acompanhamento do pedido (`app/pedido/[id].tsx`) mostra mapa com a posição do motorista, nome do motorista e veículo (`GET /entregas/:id/resumo`) e ETA/distância (`GET /tracking/drivers/:id/eta`) enquanto a entrega está `EM_DESLOCAMENTO`, atualizado via Socket.IO (`entrega.subscribe` + evento `motorista.location`). A Home tem um card "Seu pedido está a caminho" com o mesmo resumo, exibido automaticamente quando há um pedido `EM_ENTREGA` com a entrega em deslocamento.

## Por que não microsserviços agora

O acoplamento entre módulos é só via interface de serviço (nunca acesso direto a dado alheio, com as exceções documentadas e justificadas em `DECISIONS.md`). Extrair `entregas` ou `rastreamento` como serviço próprio no futuro significa: (1) trocar a chamada de método por uma chamada HTTP/gRPC ou mensagem RabbitMQ — o barramento de eventos já existe — e (2) mover o schema Mongoose correspondente. Nenhuma regra de negócio precisa ser reescrita.

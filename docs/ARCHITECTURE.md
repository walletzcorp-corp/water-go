# Arquitetura — WaterGo V1

## Visão geral

Monólito modular em monorepo pnpm. Cada bounded context é um módulo NestJS isolado, comunicando-se por injeção de serviços (nunca por acesso direto a schema de outro módulo, exceto casos documentados em `DECISIONS.md`). Isso permite extrair qualquer módulo para um serviço próprio no futuro sem reescrever regra de negócio: bastaria trocar a chamada de serviço local por uma chamada de rede/fila.

```
watergo/
├── apps/
│   ├── api/        # NestJS — API REST + Socket.IO + workers
│   ├── web/         # React + Vite — painéis cliente / fornecedor / admin
│   └── driver/       # Expo (React Native) — app do motorista
├── packages/
│   ├── contracts/    # Enums, tipos de DTO, state machine de entrega, eventos de socket
│   ├── config/       # Constantes compartilhadas (paginação, upload, GPS throttle)
│   └── validation/   # Schemas Zod compartilhados entre web e driver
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
| `entregas` | **state machine** de status, atribuição de motorista/caminhão, comprovante |
| `rastreamento` | pontos de GPS, throttle, broadcast Socket.IO |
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
- `pedido:<pedidoId>` / `entrega:<entregaId>` — assinatura sob demanda pelo cliente (`pedido.subscribe` / `entrega.subscribe`)

A localização do motorista (`motorista.location`) só é emitida para as rooms `entrega:<id>` e `pedido:<id>` da entrega em questão — nunca em broadcast geral — e só quando a entrega está `EM_DESLOCAMENTO`.

### Infra assíncrona

- **RabbitMQ**: barramento de eventos de domínio (exchange topic `watergo.events`), publicado de forma *fire-and-forget*.
- **BullMQ**: fila `notifications`, job `push-dispatch`, processado por `NotificacoesProcessor`, que chama o `PushAdapter` (Firebase) só se configurado.
- **Mongoose**: cada schema usa `baseSchemaOptions` (timestamps automáticos + `toJSON` que expõe `id` em vez de `_id`).

### Segurança

Helmet, CORS configurável por `CORS_ORIGINS`, `ThrottlerGuard` global (mais restritivo em `/auth/login`), `ValidationPipe` global (`whitelist` + `forbidNonWhitelisted` + `transform`), filtro global de exceções que nunca vaza stack trace ao cliente, upload limitado por tamanho e MIME, RBAC (`RolesGuard`) em todo endpoint sensível.

## Web (`apps/web`)

React + Vite + React Router + TanStack Query (cache e refetch) + React Hook Form + Zod. Um único app com três áreas protegidas por role (`/cliente`, `/fornecedor`, `/admin`), cada uma com seu próprio `DashboardLayout` (sidebar) e conjunto de páginas. `AuthProvider` guarda o usuário logado e conecta o socket; `ProtectedRoute` bloqueia por role. Mapas operacionais usam Leaflet + OpenStreetMap.

## App motorista (`apps/driver`)

Expo + Expo Router (rotas por arquivo) + TypeScript. `AuthProvider` usa `expo-secure-store` para os tokens (nunca `AsyncStorage` puro, que não é criptografado). `useLocationTracking` liga o `expo-location.watchPositionAsync` **somente** enquanto a entrega está `EM_DESLOCAMENTO`, com throttle de tempo e distância, e envia cada ponto para `POST /entregas/:id/rastreamento`. Fotos e assinatura usam câmera real do dispositivo. Navegação externa abre Google Maps/Waze via deep link.

## Por que não microsserviços agora

O acoplamento entre módulos é só via interface de serviço (nunca acesso direto a dado alheio, com as exceções documentadas e justificadas em `DECISIONS.md`). Extrair `entregas` ou `rastreamento` como serviço próprio no futuro significa: (1) trocar a chamada de método por uma chamada HTTP/gRPC ou mensagem RabbitMQ — o barramento de eventos já existe — e (2) mover o schema Mongoose correspondente. Nenhuma regra de negócio precisa ser reescrita.

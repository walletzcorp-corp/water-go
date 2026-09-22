# WaterGo

Plataforma de logística para entrega de água (potável e para piscina), conectando clientes, fornecedores (distribuidoras) e motoristas, com rastreamento em tempo real, comprovante digital e painel administrativo.

Monorepo pnpm com backend NestJS, frontend web React e app mobile Expo para motoristas. Veja `docs/ARCHITECTURE.md` para a arquitetura completa, `docs/BUSINESS_RULES.md` para as regras de negócio, `docs/API.md` para a referência de endpoints e `docs/DECISIONS.md` para decisões técnicas tomadas durante a implementação.

## Pré-requisitos

- Node.js 22+
- pnpm 9+ (`corepack enable` ou `npm i -g pnpm`)
- Docker + Docker Compose (para MongoDB, Redis e RabbitMQ locais)
- Para o app do motorista: Expo Go instalado no celular (mais simples) ou Android Studio / Xcode para emuladores

## Instalação

```bash
git clone <repo>
cd watergo
cp .env.example .env
pnpm install
```

## Configuração

O arquivo `.env` na raiz é lido por todos os apps (API, web e o app do motorista, este último apenas em desenvolvimento via Expo). Variáveis relevantes:

- `MONGODB_URI`, `REDIS_HOST`/`PORT`, `RABBITMQ_URL` — infraestrutura (valores padrão já funcionam com o `docker-compose.yml`)
- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` — **gere valores fortes em produção** (`openssl rand -hex 32`); em produção a API recusa subir com os valores de exemplo
- `FIREBASE_*` — opcional; sem essas variáveis, o app continua funcionando normalmente com notificações apenas internas (sem push)
- `MERCADOPAGO_ACCESS_TOKEN` — opcional; sem essa variável, pagamentos ficam com status `INDISPONIVEL` (nunca simulados)
- `VITE_API_URL` / `VITE_SOCKET_URL` — usados pelo app web
- `EXPO_PUBLIC_API_URL` / `EXPO_PUBLIC_SOCKET_URL` — usados pelo app do motorista (troque `localhost` pelo IP da sua máquina na rede local ao testar em um celular físico)

## Subindo a infraestrutura

```bash
docker compose up -d
```

Isso inicializa MongoDB (27017), Redis (6379) e RabbitMQ (5672, painel de gestão em 15672).

## Populando dados de desenvolvimento (seed)

```bash
pnpm --filter @watergo/api run seed
```

Cria 1 admin, 1 cliente, 1 fornecedor, 1 motorista e 1 caminhão (credenciais abaixo). **Nunca rode em produção** — o script recusa executar se `NODE_ENV=production`.

## Executando em desenvolvimento

```bash
pnpm dev
```

Sobe a API (`http://localhost:3000`) e o web (`http://localhost:5173`) em paralelo. Para o app do motorista (processo à parte, pois abre o Metro bundler do Expo):

```bash
pnpm --filter @watergo/driver run dev
```

Escaneie o QR code com o app **Expo Go** (Android/iOS) ou pressione `a`/`i` para abrir num emulador.

Swagger/OpenAPI: `http://localhost:3000/api/docs`.

## Testes

```bash
pnpm test          # unitários + integração (todos os workspaces)
pnpm test:e2e       # E2E do fluxo principal (apps/api) via Supertest + mongodb-memory-server
```

O teste E2E cobre o fluxo completo de aceite: login do cliente → criar pedido → login do fornecedor → cotar → cliente seleciona → fornecedor confirma → atribuição de motorista/caminhão → aceite do motorista → deslocamento com GPS → chegada → descarga → fotos → bloqueio de finalização sem assinatura → assinatura → finalização → pedido concluído → comprovante → avaliação → checagens de RBAC e da state machine.

Para o app web, testes E2E com Playwright:

```bash
pnpm --filter @watergo/web exec playwright install chromium   # uma vez
pnpm --filter @watergo/web run test:e2e
```

## Build

```bash
pnpm build
```

Compila `packages/*` (typecheck) e gera o build de produção da API (`apps/api/dist`) e do web (`apps/web/dist`). O app do motorista não tem "build" local — publicação é feita via `eas build` (fora do escopo deste ambiente local).

## Estrutura do monorepo

```
apps/api        NestJS — API REST + Socket.IO + workers (BullMQ) + mensageria (RabbitMQ)
apps/web        React + Vite — painéis Cliente / Fornecedor / Admin
apps/driver      Expo (React Native) — app do motorista
packages/contracts   Enums, tipos e state machine compartilhados
packages/config      Constantes compartilhadas
packages/validation  Schemas Zod compartilhados (web + driver)
docs/                Documentação
```

## Acessos de desenvolvimento (seed)

| Perfil | E-mail | Senha |
|---|---|---|
| Admin | `admin@watergo.dev` | `Admin@123` |
| Cliente | `cliente@watergo.dev` | `Cliente@123` |
| Fornecedor | `fornecedor@watergo.dev` | `Fornecedor@123` |
| Motorista | `motorista@watergo.dev` | `Motorista@123` (usar no app mobile) |

## Licença

Uso interno / demonstração.

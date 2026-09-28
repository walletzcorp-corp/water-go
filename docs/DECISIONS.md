# Decisões técnicas — WaterGo V1

Registro resumido de decisões tomadas de forma autônoma durante a implementação, quando a especificação permitia mais de uma alternativa razoável.

## Arquitetura

- **Monólito modular** com um módulo NestJS por domínio (`modules/*`), cada um com `schema` (Mongoose), `service`, `controller`, `dto` e `module`. Módulos com regra de negócio real (entregas, notificações, pagamentos, fotos) ganham uma camada extra de domínio (state machine, providers). Módulos puramente CRUD não recebem camadas extras — evita abstração sem ganho (regra explícita do briefing).
- **Dependências entre módulos são sempre unidirecionais.** Onde dois módulos precisariam depender um do outro (ex.: `Fotos` e `Entregas` ambos precisam validar posse da entrega pelo motorista), o módulo "folha" registra o schema Mongoose da entidade alheia via `MongooseModule.forFeature` e injeta o `Model` diretamente, em vez de importar o módulo inteiro. Isso evita dependência circular do Nest sem duplicar regra de negócio.
- **Pacotes compartilhados (`packages/contracts`, `packages/config`) têm build próprio** (`tsc` → `dist/*.js` + `.d.ts`), consumidos pela API via `node_modules` normalmente. Descoberto durante QA: consumi-los como TypeScript cru (`main` apontando para `src/index.ts`) fazia o compilador da API expandir seu `rootDir` para fora de `apps/api/src`, gerando `dist/apps/api/src/main.js` em vez de `dist/main.js` — quebrando `nest start`/`node dist/main.js`. `packages/validation` continua como fonte TS crua (sem build) porque só é consumido por bundlers (Vite/Metro), que lidam bem com TS puro; dar-lhe um build em CommonJS quebrava a análise estática de exports nomeados do Rollup para os reexports do TypeScript.
- **`incremental: true` foi removido do `tsconfig.json` da API.** Rodar `tsc --noEmit` (typecheck) e depois `nest build` com o mesmo `tsconfig.json` fazia o cache incremental do primeiro comando "envenenar" o segundo: o build terminava com sucesso (exit 0) mas sem emitir nenhum arquivo. Sem `incremental`, cada build é sempre do zero — mais simples e confiável, sem perda de desempenho perceptível neste projeto.
- **Build dos pacotes compartilhados é sequencial, não paralelo.** `pnpm --filter A --filter B run build` executando em paralelo neste ambiente ocasionalmente gravava a saída compilada dentro de `src/` em vez de `dist/` (condição de corrida entre os dois processos `tsc`). O script `build:packages` encadeia os builds com `&&` em vez de rodá-los na mesma chamada `--filter`.
- **Sem transações multi-documento do MongoDB.** O MongoDB local via Docker Compose roda como *standalone* (não replica set), que não suporta `session.startTransaction()`. Em vez disso, a atomicidade onde importa de verdade — seleção de cotação — é garantida por `findOneAndUpdate` com precondição de status (`{ _id, status: ABERTO }`), que é atômico no nível do documento e resolve exatamente a race condition descrita no briefing sem exigir replica set. Testado em `pedidos.service.spec.ts` com duas seleções concorrentes via `Promise.allSettled`.

## Autenticação

- Access token JWT (15 min) + refresh token JWT opaco ao cliente (30 dias), com **rotação**: cada refresh gera um novo `jti`, cujo hash (argon2) substitui o anterior no usuário. Reuso de um `jti` já rotacionado revoga a sessão inteira (proteção contra roubo de refresh token).
- Senhas com `argon2` (não bcrypt) — mais resistente a ataques de hardware dedicado.
- `RolesGuard`/`JwtAuthGuard` aplicados **globalmente** (`APP_GUARD`) e também localmente por controller para clareza/defesa em profundidade; rotas públicas usam `@Public()`.

## Domínio

- **Pedido não tem estado `EM_COTACAO` separado de `ABERTO`** — um pedido `ABERTO` já está recebendo cotações; simplificação deliberada (menos um estado sem comportamento distinto).
- **Transições de entrega são validadas em um único ponto**: `EntregaStateMachineService` (consultando a tabela `ENTREGA_TRANSITIONS` em `packages/contracts`, compartilhada com os frontends apenas para habilitar/desabilitar UI — nunca como fonte de verdade). O backend sempre revalida.
- **Finalização de entrega exige assinatura registrada** (checagem hard no backend). Fotos "depois" são fortemente recomendadas na UI mas não bloqueiam a finalização — decisão de escopo para não engessar o motorista em situações excepcionais (ex.: cliente ausente already coberto por ocorrência).
- **Motorista pertence a uma empresa (fornecedor) via `empresaId`.** O JWT de um motorista carrega `fornecedorId = motorista.empresaId`, permitindo os guards de autorização por empresa sem consulta extra em cada request.

## Notificações / mensageria

- **RabbitMQ é usado como barramento de eventos** (exchange `topic` `watergo.events`), preparando a extração futura de módulos para serviços independentes, mas a criação do registro de notificação e a emissão via Socket.IO são **síncronas e não dependem do RabbitMQ estar no ar** — a central de notificações interna nunca quebra por indisponibilidade de infra externa.
- **BullMQ processa o *dispatch* de push** (Firebase) de forma assíncrola. Sem `FIREBASE_*` configurado, o job processor apenas confirma que a notificação permanece interna — nunca finge sucesso de push.
- Publicação no RabbitMQ e enfileiramento no BullMQ são **fire-and-forget** (erros logados, nunca propagados) — garante que uma falha de infraestrutura de mensageria jamais derruba o fluxo principal (criar pedido, cotar, etc.), incluindo em ambientes de teste sem Redis/RabbitMQ disponíveis.

## Pagamentos

- `PaymentProvider` é uma interface; a implementação concreta (`MercadoPagoProvider`) só é chamada quando `MERCADOPAGO_ACCESS_TOKEN` está definido. Sem a credencial, todo pagamento é criado com status `INDISPONIVEL` e motivo explícito — nunca simula aprovação.

## Armazenamento de arquivos

- `StorageProvider` é uma interface; `LocalStorageProvider` grava em `UPLOAD_DIR` e serve via `/uploads`. Trocar para S3/Cloud Storage no futuro é implementar a interface e trocar o provider no `StorageModule`, sem tocar em `fotos`, `assinaturas` ou `ocorrencias`.
- **`/uploads` usa `Cross-Origin-Resource-Policy: cross-origin`** (em vez do padrão `same-origin` do Helmet). Descoberto durante QA manual: com o padrão, o navegador bloqueia silenciosamente o carregamento de `<img>` cujo `src` aponta para a API quando a página é servida pelo Web (`localhost:5173` → `localhost:3000`, portas/origens diferentes por desenho) — o arquivo continua 100% acessível via requisição direta (`curl`), só a renderização como imagem embutida é que falha. Todas as demais políticas do Helmet permanecem no padrão restritivo.

## Frontend Web

- Apenas **um app React** (`apps/web`) com três áreas de rotas protegidas por `role` (`/cliente`, `/fornecedor`, `/admin`), em vez de três apps separados — menos duplicação de infraestrutura (auth, API client, design system) para um MVP.
- Mapas com Leaflet/OpenStreetMap (sem chave de API paga), conforme pedido.

## Camada mobile (apps/mobile + apps/driver)

- **`packages/mobile-ui`** (novo): componentes de UI (`Screen`, `Card`, `PrimaryButton`, `StatusPill`, `LeafletMap`, etc.) e tema de cores compartilhados entre os dois apps Expo, com build `tsc` real (JSX compilado para JS puro, consumido via `node_modules` normalmente) — mesma razão de `contracts`/`config`: builds compilados evitam problemas de resolução do Metro com pacotes de workspace em TypeScript cru. `apps/driver` foi migrado para consumir cores/componentes de lá (seus arquivos locais `src/theme/colors.ts` e `src/components/ui.tsx` viraram re-exports finos, sem risco de quebrar nenhuma tela existente).
- **Mapas no mobile usam WebView + Leaflet/OpenStreetMap** (`LeafletMap` em `packages/mobile-ui`), não `react-native-maps`. Mesma decisão já tomada para o Web (sem chave de API paga) e evita a exigência de uma API key do Google Maps só para exibir o mapa no Android, que não está disponível neste ambiente.
- **Recuperação de senha** (nova, pequena adição ao backend): `POST /auth/forgot-password` e `POST /auth/reset-password`, usando o mesmo padrão de token JWT + hash argon2 de uso único já usado no refresh token (30 min de validade, invalida sessões existentes ao redefinir). Sem provedor de e-mail configurado neste ambiente, o link é apenas registrado no log do servidor (nunca simula envio) — mesmo padrão de "reporta indisponível, nunca finge sucesso" já usado em `PaymentProvider`/push.
- **`@babel/runtime` e `@expo/metro-runtime` precisam ser dependências diretas** de `apps/driver`/`apps/mobile` (não apenas transitivas). Com pnpm em modo estrito (sem phantom dependencies), o código do próprio app não enxerga dependências de pacotes que ele não declara diretamente — isto quebra a compilação de JSX (`@babel/runtime`) e o entry point do Expo Router (`@expo/metro-runtime`) mesmo em monorepos pnpm "normais", não é específico deste sandbox.
- **`metro.config.js` em ambos os apps habilita `resolver.unstable_enableSymlinks`** e adiciona `packages/` aos `watchFolders` — necessário para o Metro seguir corretamente os symlinks de pacotes de workspace do pnpm. Deliberadamente **não** inclui a raiz inteira do monorepo (o que incluiria os apps irmãos) para evitar colisão de rotas do Expo Router entre `apps/driver/app` e `apps/mobile/app` (ambos têm arquivos como `(tabs)/home.tsx`). Também **não** habilita `unstable_enablePackageExports`, pois isso faz alguns pacotes (ex.: `axios`) resolverem sua build para Node.js em vez da build para browser/RN.

## Preview web dos apps Expo (react-native-web)

- **`react-dom`/`react-native-web` adicionados como dependências reais** de `apps/mobile` e `apps/driver` (e como devDependency/peerDependency opcional de `packages/mobile-ui`), habilitando `expo start --web` — útil para rodar os apps no navegador do PC sem emulador, além do fluxo normal via Expo Go/dispositivo físico. Zero impacto no app nativo: são bundles/plataformas totalmente separados (`Platform.OS`).
- **`expo-secure-store` não tem implementação real na web** (é uma API de keychain/keystore nativo). `token-store.ts` (em ambos os apps) usa `Platform.OS === "web"` para cair em `localStorage` nesse caso; o app nativo real continua usando o SecureStore de verdade — nunca finge segurança que não existe, é só uma acomodação para o preview de desenvolvimento.
- **A URL da API/Socket no preview web é derivada do host da própria página** (`resolve-api-url.ts`, em ambos os apps), não do valor fixo em `EXPO_PUBLIC_API_URL`. Motivo: esse valor aponta para o IP de rede da máquina (necessário para testar em device físico via Expo Go), mas o preview web já é servido pela mesma máquina que roda a API — em alguns ambientes (ex.: sandboxes) o navegador consegue rotear para `localhost` mas não para o IP de rede da própria máquina (roteamento "hairpin" bloqueado), fazendo requisições travarem sem erro claro. Resolver o host a partir de `window.location` funciona nos dois cenários (aberto localmente ou por outro device na rede) sem precisar de duas configurações.
- **`CORS_ORIGINS` inclui as portas dos dois preview web dos apps Expo** (8081/8082) além da porta do Web (5173), incluindo as variantes com o IP de rede — necessário para o preview funcionar tanto localmente quanto quando aberto por outro device na LAN.

## App motorista

- Fotos e assinatura usam **`expo-image-picker`** (câmera nativa) em vez de uma `CameraView` customizada — mesma garantia de "usar a câmera real do dispositivo", com muito menos código e superfície de bugs, alinhado a "evite abstrações inúteis".
- Assinatura usa `react-native-signature-canvas` (canvas HTML5 dentro de uma WebView) — é o padrão de mercado para assinatura desenhada em apps RN/Expo.
- Navegação usa deep links nativos do Google Maps/Waze com fallback para a versão web, nunca um motor de rotas próprio (proibido pelo briefing).

## Ambiente de execução deste sandbox (não é parte do produto)

- Este ambiente de desenvolvimento não possui Docker, então os testes de integração/E2E do backend usam `mongodb-memory-server` (binário real do MongoDB, baixado sob demanda) em vez do container. Em uma máquina com Docker, o comportamento é idêntico.
- Foi necessário relocar o *virtual store* do pnpm (`~/.npmrc` → `virtual-store-dir`) porque o caminho do workspace deste sandbox específico excede o limite de 260 caracteres do Windows, quebrando o spawn do binário nativo do esbuild usado pelo Vite. Isso não faz parte do repositório do projeto e não afeta instalações em caminhos normais.
- Essa mesma relocação do virtual store, combinada com o fato de o sandbox expor duas visões (paths) diferentes para o mesmo diretório físico do projeto, quebrava a resolução de módulos do Metro (bundler dos apps Expo) mesmo com `unstable_enableSymlinks` habilitado — o `watchFolders` do Metro não incluía por padrão o destino real dos symlinks do pnpm quando ele fica fora da árvore do projeto. `apps/driver/metro.config.js` e `apps/mobile/metro.config.js` detectam essa situação automaticamente (via `fs.realpathSync`) e adicionam o virtual store real aos `watchFolders`; em um ambiente sem relocação, esse bloco simplesmente não faz nada (try/catch).
- Para testar `apps/mobile`/`apps/driver` via Expo Go em um dispositivo físico neste sandbox, use o IP da máquina na rede local (`apps/*/​.env` → `EXPO_PUBLIC_API_URL`/`EXPO_PUBLIC_SOCKET_URL`), nunca `localhost` — o dispositivo não é a mesma máquina que roda a API.

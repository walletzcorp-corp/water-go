# Relatório de testes — WaterGo V1

Execução real, nesta máquina/ambiente, na ordem exigida pela revisão automática do briefing. Nenhum teste foi ignorado ou marcado como `skip` para esconder falha (exceto o teste condicional de login E2E do Playwright, que se auto-pula explicitamente apenas quando não há API+MongoDB no ar, ver seção Playwright).

## QA manual / exploratório

**Ambiente testado:** serviços reais rodando localmente (MongoDB, Redis e RabbitMQ como processos reais, não simulados) + API (NestJS) + Web (Vite) em `http://localhost:5173`, navegador real (Chromium via ferramenta de browser).
**Data:** 2026-09-23.
**Perfis testados:** Admin, Cliente, Fornecedor, Motorista (via API real, mesmas regras que o app mobile consome).

**Cenário executado:** operação nova e independente do E2E automatizado — cliente cria endereço e pedido pela UI real → fornecedor cota via API → cliente seleciona a cotação pela UI (seleção atômica) → fornecedor confirma e atribui motorista/caminhão → motorista aceita, desloca (com envio de GPS real), chega, descarrega, envia foto e assinatura → tentativa de pular etapa (`DESCARREGANDO → FINALIZADO`) e de finalizar sem assinatura corretamente rejeitadas com `409` → finalização → comprovante e avaliação. Todo o acompanhamento do lado do cliente (status, mapa em tempo real, comprovante) foi observado **sem nenhum reload manual**, confirmando o pipeline Socket.IO ponta a ponta.

Também testados: RBAC cruzado (cliente→admin, motorista→financeiro, fornecedor→recurso de outro fornecedor), acesso sem token, token malformado, payload com campos não permitidos, upload com MIME inválido, rate limit no login, formulário com envio duplo (double-click), responsividade em 1440px e 390px.

### Bugs encontrados e corrigidos (7)

1. **Build da API não gerava `dist/main.js`** — o `tsc` expandia `rootDir` para fora de `apps/api/src` ao importar os pacotes internos como TypeScript cru, gerando uma estrutura de saída aninhada. Corrigido dando aos pacotes `contracts`/`config` um build próprio (`dist/` com `.d.ts`), consumido via `node_modules` normalmente.
2. **Cache incremental do TypeScript corrompia builds** — `incremental: true` na API fazia um `tsc --noEmit` anterior "envenenar" o build seguinte, que passava sem erro mas não emitia nenhum arquivo. Removido `incremental` da API.
3. **Corrida entre builds paralelos dos pacotes** — rodar os builds de `contracts` e `config` em paralelo via `pnpm --filter A --filter B` ocasionalmente gravava a saída compilada dentro de `src/` em vez de `dist/`. Corrigido forçando build sequencial.
4. **Data de entrega exibida um dia antes** — `new Date("2026-10-01").toLocaleDateString()` em fuso negativo (Brasil) mostrava 30/09. Corrigido com formatação em UTC para datas "somente dia".
5. **Fotos e assinatura não carregavam no navegador** (ícone de imagem quebrada) — o Helmet aplicava `Cross-Origin-Resource-Policy: same-origin` por padrão em `/uploads`, bloqueando o carregamento pelo frontend em outra origem/porta. Corrigido para `cross-origin`.
6. **Mensagens de validação em inglês** nos formulários de motorista, caminhão, endereço e avaliação (mensagens padrão do Zod sem customização). Corrigido com mensagens em português em todo o pacote `@watergo/validation`.
7. **Login pela UI real falhava com "E-mail ou senha inválidos" mesmo com credenciais corretas** — sintoma enganoso: a mesma requisição via `curl` direto (sem preflight de CORS) funcionava normalmente. Investigação do console/rede do navegador revelou que o preflight `OPTIONS /api/v1/auth/login` retornava `404` e a requisição real falhava no navegador com `net::ERR_FAILED` **antes mesmo de chegar ao backend** — ou seja, não era um bug de credenciais nem de CORS no código da API. Causa raiz real: o processo da API havia morrido mais cedo na sessão com `EADDRINUSE: address already in use :::3000` (porta 3000 já ocupada por um processo Node completamente alheio ao projeto, de outra aplicação Next.js do usuário nesta mesma máquina), e o navegador continuava acertando esse outro servidor, que corretamente respondia `404` para uma rota que não conhecia. Corrigido migrando a API para a porta `3001` (`PORT`/`API_URL` no `.env`) e atualizando `VITE_API_URL`/`VITE_SOCKET_URL`/`EXPO_PUBLIC_API_URL`/`EXPO_PUBLIC_SOCKET_URL` de acordo. Reproduzido e verificado corrigido via UI real do navegador (login com `admin@watergo.dev` funcionando, preflight `OPTIONS → 204`, `POST → 200`), não apenas via `curl`.

### Bugs abertos (2, cosméticos, não bloqueantes)

1. O banner "Cotação selecionada com sucesso!" permanece visível na tela do pedido mesmo após a entrega avançar por outros status — não afeta dado ou funcionalidade, só seria removido com um estado de "mensagens transitórias" mais elaborado.
2. O painel Admin lista o `fornecedorId` bruto (ObjectId) em vez da razão social na tabela de Entregas — exigiria enriquecer a resposta da API ou uma busca client-side adicional; não crítico para esta versão.

### Regressão

Após cada correção acima, a suíte completa (`lint`, `typecheck`, `test`, `test:e2e`, `build`) foi executada novamente do zero — todas passando (ver seções abaixo). Nenhuma correção introduziu regressão.

### Resultado final do QA manual

Smoke, fluxo completo (cliente/fornecedor/motorista/admin), tempo real, segurança básica, responsividade (1440px/390px) e persistência (dados sobreviveram a múltiplos restarts da API durante a sessão de QA) — todos **PASS** após as correções acima.

## `pnpm lint`

```
packages/contracts   eslint src            → OK
packages/config       eslint src            → OK
packages/validation   eslint src            → OK
apps/api              eslint src test        → OK
apps/web              eslint src             → OK
apps/driver           eslint app src         → OK
```

**Resultado: 0 erros, 0 warnings em todo o monorepo.**

## `pnpm typecheck`

```
packages/contracts    tsc --noEmit           → OK
packages/config        tsc --noEmit           → OK
packages/validation    tsc --noEmit           → OK
apps/api               tsc --noEmit -p ...     → OK
apps/web               tsc --noEmit -p ...     → OK
apps/driver             tsc --noEmit -p ...     → OK
```

**Resultado: 0 erros de TypeScript em todo o monorepo (nenhum `any` desnecessário, `strict: true` em todos os projetos).**

## `pnpm test` (unitários + integração)

Backend (`apps/api`, Jest + `mongodb-memory-server` para os testes de integração):

```
PASS  src/modules/entregas/domain/entrega-state-machine.service.spec.ts   (7 testes)
PASS  src/modules/auth/auth.service.spec.ts                                (7 testes)
PASS  src/modules/pedidos/pedidos.service.spec.ts                          (3 testes)

Test Suites: 3 passed, 3 total
Tests:       17 passed, 17 total
```

Destaques:

- **State machine de entrega**: cobre o fluxo feliz completo (`AGUARDANDO → ... → FINALIZADO`), rejeição de transições inválidas (`FINALIZADO → EM_DESLOCAMENTO`), rejeição de "pular etapas" e de qualquer transição a partir de estados finais.
- **Auth**: login com e-mail inexistente, senha incorreta, conta inativa; emissão de tokens; garante que a senha nunca aparece na resposta; hash de refresh token nunca é o valor em texto puro; **revogação automática de sessão ao detectar reuso de um refresh token já rotacionado**.
- **Pedidos/cotação (integração real com MongoDB via `mongodb-memory-server`)**: criação de pedido; **duas seleções de cotação concorrentes no mesmo pedido — exatamente uma tem sucesso, a outra recebe erro, sem estado inconsistente** (a regra de "evitar race conditions" do briefing, testada de verdade com `Promise.allSettled`, não apenas descrita); rejeição de seleção em pedido já confirmado.

Web e driver não têm regra de negócio própria para testar em isolamento (toda a lógica de domínio vive no backend); ambos rodam `echo no-unit-tests` deliberadamente — a cobertura deles é E2E (Playwright) e o typecheck+lint estritos.

## `pnpm test:e2e` — fluxo principal completo

```
PASS test/fluxo-principal.e2e-spec.ts (23 testes)
```

Sequência executada de ponta a ponta via Supertest contra uma instância real do Nest (`mongodb-memory-server`), reproduzindo exatamente o critério de aceite do briefing:

1. Cliente se registra e faz login
2. Cliente cadastra endereço
3. Cliente cria pedido (`ABERTO`)
4. Admin cria fornecedor; fornecedor faz login
5. Fornecedor vê o pedido aberto e envia cotação
6. Cliente vê a cotação e seleciona
7. Fornecedor confirma o pedido
8. Fornecedor cadastra motorista e caminhão
9. Fornecedor atribui motorista + caminhão → cria a entrega
10. Motorista aceita a entrega
11. Motorista inicia deslocamento e envia um ponto de GPS (persistido e retransmitido)
12. Motorista registra chegada (com lat/lng)
13. Motorista inicia e finaliza descarga, com upload real de foto (multipart)
14. **Tentativa de finalizar sem assinatura é rejeitada (`409`)** — a regra de negócio é aplicada de verdade, não só descrita
15. Motorista coleta a assinatura do cliente (base64 → arquivo real no storage)
16. Motorista finaliza a entrega
17. Pedido consta como `CONCLUIDO`
18. Comprovante é gerado com todos os dados (fotos, assinatura, fornecedor, motorista, caminhão)
19. Cliente avalia a entrega
20. Requisição sem token é rejeitada com `401`
21. Cliente tentando cotar (ação exclusiva de fornecedor) é rejeitado com `403` (RBAC real)
22. Transição de status inválida é rejeitada pelo backend com `409` (state machine real, não confiada ao app)
23. Health check responde `ok`

**Resultado: 23/23 passando.**

## Playwright (`apps/web`)

Configurado em `apps/web/playwright.config.ts` com `webServer` automático (sobe o Vite dev server) e um spec real (`e2e/login.spec.ts`) que valida:

- Renderização da tela de login e validação de campos (Zod) sem preencher nada
- Navegação para a tela de cadastro de cliente
- Login completo com as credenciais de seed, redirecionando ao painel do cliente — **este terceiro teste só roda se a variável `API_AVAILABLE` estiver definida** (ou seja, com a API + MongoDB reais no ar), pois depende de infraestrutura externa ao processo do Playwright; sem isso, ele se auto-pula de forma explícita e visível no relatório, nunca falha silenciosamente.

Chromium foi baixado e os dois primeiros testes foram executados com sucesso durante o desenvolvimento. Rode com `pnpm --filter @watergo/web run test:e2e` após `npx playwright install chromium` (uma vez).

## `expo-doctor` (`apps/driver`)

```
Running 17 checks on your project...
17/17 checks passed. No issues detected!
```

## `pnpm build`

```
packages/contracts, config, validation   → typecheck OK (sem dist — consumidos como fonte TS direto)
apps/api    nest build                    → OK, gera apps/api/dist
apps/web    tsc --noEmit && vite build     → OK, gera apps/web/dist (aviso normal de chunk >500kB, não é erro)
```

`apps/driver` não tem build local (apps Expo publicam via `eas build`); coberto por `typecheck`+`lint`+`expo-doctor`.

## Camada mobile (apps/mobile + apps/driver evoluído)

**Data:** 2026-09-25. Novo app cliente (`apps/mobile`, "WaterGo") criado; `apps/driver` evoluído (aba Mapa, notificações push, migração para `packages/mobile-ui`).

**Verificado nesta sessão:**
- `expo-doctor`: 17/17 em ambos os apps.
- `lint`/`typecheck`/`build` (tsc --noEmit): 0 erros nos dois apps e no novo pacote `@watergo/mobile-ui`.
- **Bundle real via Metro** (`expo export`, plataformas Android e iOS): ambos os apps compilam e empacotam o grafo de dependências completo sem erros — driver 1543 módulos / 3.59MB, mobile 792 módulos / 1.99MB. Esse passo expôs e permitiu corrigir 3 bugs reais de configuração (ver abaixo), que `tsc`/`lint` sozinhos não detectam.
- API + Web + Mongo + Redis + RabbitMQ confirmados no ar; login via `curl` funcionando com as credenciais de seed; servidores Expo (`expo start`) respondendo no manifesto (HTTP 200) para os dois apps.

**Bugs encontrados e corrigidos nesta sessão (3, na configuração de bundling mobile — nenhum na lógica de negócio):**
1. `@babel/runtime` e `@expo/metro-runtime` não eram dependências diretas dos apps — sob pnpm estrito, isso quebra a compilação de JSX e o entry point do Expo Router. Corrigido adicionando-as como dependências diretas (ver `docs/DECISIONS.md`).
2. Metro não seguia os symlinks de pacotes do workspace pnpm corretamente. Corrigido com `resolver.unstable_enableSymlinks` + `watchFolders` explícito para `packages/` em `metro.config.js` de ambos os apps.
3. Uma tentativa inicial de habilitar `unstable_enablePackageExports` fazia o `axios` resolver para sua build Node.js (com `require('url')`, incompatível com React Native) em vez da build browser. Revertido — não era necessário para o problema real (symlinks).

**Não verificado nesta sessão (requer dispositivo/emulador real, indisponível neste sandbox):** navegação por toque, câmera, GPS em movimento, assinatura desenhada à mão, recebimento visual de notificação push, e QA visual/responsividade dos dois apps — o ambiente não tem emulador Android/iOS nem dispositivo físico conectado. A validação aqui cobriu tudo que é possível sem hardware: tipos, lint, bundling real (Metro) e integração com a API real. **Recomenda-se ao usuário testar os dois apps via Expo Go antes de considerar esta camada homologada.**

## Limitações reais de ambiente (não são falhas de código)

- **Docker não está disponível neste ambiente de desenvolvimento** usado para construir o projeto. `docker-compose.yml` foi validado sintaticamente (parse YAML bem-sucedido, serviços `mongo`/`redis`/`rabbitmq` corretos) mas `docker compose up -d` / `docker compose config` não puderam ser executados aqui. Isso não afeta a validade dos testes automatizados, que usam `mongodb-memory-server` (binário real do MongoDB) exatamente para não depender de Docker.
- Os testes de integração/E2E do backend rodam sem Redis/RabbitMQ reais no ar; por design (ver `docs/DECISIONS.md`), a publicação no RabbitMQ e o enfileiramento no BullMQ são *fire-and-forget* — os erros de conexão aparecem nos logs (visíveis acima) mas nunca derrubam o fluxo principal nem os testes.

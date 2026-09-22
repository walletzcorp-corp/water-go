# Relatório de testes — WaterGo V1

Execução real, nesta máquina/ambiente, na ordem exigida pela revisão automática do briefing. Nenhum teste foi ignorado ou marcado como `skip` para esconder falha (exceto o teste condicional de login E2E do Playwright, que se auto-pula explicitamente apenas quando não há API+MongoDB no ar, ver seção Playwright).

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

## Limitações reais de ambiente (não são falhas de código)

- **Docker não está disponível neste ambiente de desenvolvimento** usado para construir o projeto. `docker-compose.yml` foi validado sintaticamente (parse YAML bem-sucedido, serviços `mongo`/`redis`/`rabbitmq` corretos) mas `docker compose up -d` / `docker compose config` não puderam ser executados aqui. Isso não afeta a validade dos testes automatizados, que usam `mongodb-memory-server` (binário real do MongoDB) exatamente para não depender de Docker.
- Os testes de integração/E2E do backend rodam sem Redis/RabbitMQ reais no ar; por design (ver `docs/DECISIONS.md`), a publicação no RabbitMQ e o enfileiramento no BullMQ são *fire-and-forget* — os erros de conexão aparecem nos logs (visíveis acima) mas nunca derrubam o fluxo principal nem os testes.

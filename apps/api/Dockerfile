# syntax=docker/dockerfile:1
# Contexto de build: raiz do repositório (pnpm workspace).
#   docker build -f apps/api/Dockerfile .

FROM node:22-bookworm-slim AS build
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /repo
COPY . .
RUN --mount=type=cache,id=pnpm-watergo,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter @watergo/api...
RUN pnpm --filter @watergo/contracts run build \
 && pnpm --filter @watergo/config run build \
 && pnpm --filter @watergo/api run build
# Só as dependências de produção da API, com os pacotes do workspace já compilados
RUN --mount=type=cache,id=pnpm-watergo,target=/root/.local/share/pnpm/store \
    pnpm --filter @watergo/api deploy --prod /out

FROM node:22-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out/node_modules node_modules
COPY --from=build /out/package.json package.json
COPY --from=build /repo/apps/api/dist dist
# Garante o código compilado dos pacotes do workspace (o deploy pode ignorar dist/)
COPY --from=build /repo/packages/contracts/dist node_modules/@watergo/contracts/dist
COPY --from=build /repo/packages/config/dist node_modules/@watergo/config/dist
# Fotos e assinaturas: montar um volume aqui
RUN mkdir -p uploads && chown node:node uploads
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]

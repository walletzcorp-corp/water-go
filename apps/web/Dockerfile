# syntax=docker/dockerfile:1
# Contexto de build: raiz do repositório (pnpm workspace).
# As VITE_* entram no pacote durante o build.

FROM node:22-bookworm-slim AS build
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /repo
COPY . .
RUN --mount=type=cache,id=pnpm-watergo,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter @watergo/web...
ARG VITE_BASE_PATH=/
ARG VITE_API_URL
ARG VITE_SOCKET_URL=
ARG VITE_SOCKET_PATH=/socket.io
ENV VITE_BASE_PATH=$VITE_BASE_PATH VITE_API_URL=$VITE_API_URL \
    VITE_SOCKET_URL=$VITE_SOCKET_URL VITE_SOCKET_PATH=$VITE_SOCKET_PATH
RUN pnpm --filter @watergo/contracts run build \
 && pnpm --filter @watergo/config run build \
 && pnpm --filter @watergo/web run build

FROM nginxinc/nginx-unprivileged:1.27-alpine
ARG VITE_BASE_PATH=/
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html${VITE_BASE_PATH}
EXPOSE 8080

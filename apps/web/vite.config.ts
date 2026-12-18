import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react()],
  // Subcaminho em produção (ex.: /water-go/); o build lê VITE_BASE_PATH do ambiente
  base: process.env.VITE_BASE_PATH ?? "/",
  envDir: resolve(__dirname, "../.."),
  envPrefix: "VITE_",
  server: {
    port: 5173,
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
      // Os pacotes compartilhados publicam dist/ compilado em CommonJS
      // (para o apps/api rodar via Node puro). O Rollup nem sempre
      // consegue estaticamente resolver os reexports desse CJS gerado
      // pelo TypeScript, então apontamos direto para o código-fonte
      // TypeScript aqui — o esbuild/Vite processa isso nativamente.
      "@watergo/contracts": resolve(__dirname, "../../packages/contracts/src"),
      "@watergo/config": resolve(__dirname, "../../packages/config/src"),
    },
  },
});

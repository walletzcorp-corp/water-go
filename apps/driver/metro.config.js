const { getDefaultConfig } = require("expo/metro-config");
const fs = require("node:fs");
const path = require("node:path");

const config = getDefaultConfig(__dirname);

// Necessário para monorepos pnpm: as dependências do workspace (@watergo/*)
// e os próprios pacotes de node_modules ficam fora de apps/driver via
// symlink (pnpm virtual store). Sem isto o Metro falha ao resolver esses
// caminhos neste ambiente específico.
config.resolver.unstable_enableSymlinks = true;

// O Metro restringe a resolução de módulos aos `watchFolders` configurados.
// Quando o virtual store do pnpm é relocado para fora da árvore do projeto
// (via `virtual-store-dir` no .npmrc — necessário neste ambiente por causa
// do limite de caminho do Windows), o destino real dos symlinks de
// node_modules fica fora desses watchFolders por padrão. Resolvemos o
// caminho real de um pacote conhecido para descobrir a raiz do virtual
// store e adicioná-la explicitamente.
// Apenas packages/ (dependências de workspace reais) é adicionado — NÃO a
// raiz inteira do monorepo, que incluiria os apps irmãos (driver/mobile/web)
// e faria o Metro colidir arquivos de mesmo nome (ex.: "(tabs)/home.tsx")
// entre os dois apps Expo no mesmo haste map.
const packagesRoot = path.resolve(__dirname, "../../packages");
const extraWatchFolders = [packagesRoot];
try {
  const realExpoPath = fs.realpathSync(path.join(__dirname, "node_modules", "expo"));
  extraWatchFolders.push(path.dirname(path.dirname(path.dirname(realExpoPath))));
} catch {
  // ambiente sem virtual-store-dir relocado: nada a fazer
}
config.watchFolders = [...new Set([...(config.watchFolders ?? []), ...extraWatchFolders])];

module.exports = config;

/**
 * No preview web do Expo, usa o mesmo host de onde a página foi carregada
 * (localhost ou o IP de rede, dependendo de como o preview foi aberto),
 * mantendo apenas a porta configurada via EXPO_PUBLIC_API_URL. Isso evita
 * apontar para um host inalcançável a partir do navegador (ex.: um IP de
 * rede que só o dispositivo físico consegue rotear, não o preview web).
 */
export function resolveApiUrl(configuredUrl: string): string {
  if (typeof window === "undefined" || !window.location) {
    return configuredUrl;
  }
  try {
    const configured = new URL(configuredUrl);
    return `${window.location.protocol}//${window.location.hostname}:${configured.port || "80"}`;
  } catch {
    return configuredUrl;
  }
}

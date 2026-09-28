export type FleetDriverStatus = "DISPONIVEL" | "EM_ROTA" | "CHEGOU" | "DESCARREGANDO" | "OFFLINE" | "STALE";

/**
 * Deriva se uma posição ainda é considerada "fresca" comparando o timestamp
 * reportado com o momento atual. Uma posição mais antiga que metade do TTL
 * configurado é marcada como STALE (o motorista pode ter perdido conexão),
 * mesmo que a chave Redis ainda não tenha expirado.
 */
export function isLocationStale(timestampIso: string, ttlSeconds: number): boolean {
  const ageMs = Date.now() - new Date(timestampIso).getTime();
  return ageMs > (ttlSeconds * 1000) / 2;
}

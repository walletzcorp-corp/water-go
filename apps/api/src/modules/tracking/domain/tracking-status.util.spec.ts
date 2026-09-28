import { isLocationStale } from "./tracking-status.util";

describe("isLocationStale", () => {
  const TTL = 90;

  it("considera uma posição recente como não STALE", () => {
    const agora = new Date().toISOString();
    expect(isLocationStale(agora, TTL)).toBe(false);
  });

  it("considera STALE uma posição mais antiga que metade do TTL", () => {
    const antiga = new Date(Date.now() - 60_000).toISOString(); // 60s > 45s (metade de 90s)
    expect(isLocationStale(antiga, TTL)).toBe(true);
  });

  it("não considera STALE uma posição levemente antiga, dentro de metade do TTL", () => {
    const recente = new Date(Date.now() - 10_000).toISOString(); // 10s < 45s
    expect(isLocationStale(recente, TTL)).toBe(false);
  });
});

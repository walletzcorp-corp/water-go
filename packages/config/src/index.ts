export const API_PREFIX = "api/v1";
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const MAX_UPLOAD_SIZE_BYTES = 8 * 1024 * 1024; // 8MB
export const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const ACCESS_TOKEN_TTL = "15m";
export const REFRESH_TOKEN_TTL_DAYS = 30;
export const GPS_MIN_INTERVAL_MS = 8000;
export const CHEGADA_RAIO_METROS_ALERTA = 1000;

// Frequência adaptativa de GPS do app do motorista: intervalo curto quando
// em movimento, mais longo quando praticamente parado (economiza bateria e
// evita inundar a API). Mesmos valores padrão do backend (TRACKING_INTERVAL_*).
export const TRACKING_INTERVAL_MOVING_MS = 4000;
export const TRACKING_INTERVAL_IDLE_MS = 15000;
export const TRACKING_MOVING_SPEED_THRESHOLD_MS = 1; // m/s (~3.6 km/h)
export const TRACKING_OFFLINE_QUEUE_MAX = 20;

export function resolveApiBaseUrl(envValue: string | undefined, fallback: string): string {
  return envValue && envValue.length > 0 ? envValue : fallback;
}

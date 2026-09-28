export interface AppConfig {
  nodeEnv: string;
  port: number;
  mongodbUri: string;
  redis: { host: string; port: number; password?: string };
  rabbitmqUrl: string;
  jwt: {
    accessSecret: string;
    refreshSecret: string;
    accessTtl: string;
    refreshTtlDays: number;
  };
  corsOrigins: string[];
  uploadDir: string;
  maxUploadSizeBytes: number;
  firebase: { projectId?: string; clientEmail?: string; privateKey?: string };
  mercadoPagoAccessToken?: string;
  rateLimit: { ttl: number; max: number };
  routing: { provider: string; baseUrl?: string };
  mapTileUrl: string;
  wazeEnabled: boolean;
  googleMapsEnabled: boolean;
  navigationConnectEnabled: boolean;
  tracking: { ttlSeconds: number; intervalMovingMs: number; intervalIdleMs: number };
}

export default (): AppConfig => ({
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: parseInt(process.env.PORT ?? "3000", 10),
  mongodbUri: process.env.MONGODB_URI as string,
  redis: {
    host: process.env.REDIS_HOST as string,
    port: parseInt(process.env.REDIS_PORT ?? "6379", 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },
  rabbitmqUrl: process.env.RABBITMQ_URL as string,
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET as string,
    refreshSecret: process.env.JWT_REFRESH_SECRET as string,
    accessTtl: process.env.JWT_ACCESS_TTL ?? "15m",
    refreshTtlDays: parseInt(process.env.JWT_REFRESH_TTL_DAYS ?? "30", 10),
  },
  corsOrigins: (process.env.CORS_ORIGINS ?? "").split(",").filter(Boolean),
  uploadDir: process.env.UPLOAD_DIR ?? "./uploads",
  maxUploadSizeBytes: parseInt(process.env.MAX_UPLOAD_SIZE_BYTES ?? "8388608", 10),
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || undefined,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || undefined,
    privateKey: process.env.FIREBASE_PRIVATE_KEY || undefined,
  },
  mercadoPagoAccessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || undefined,
  rateLimit: {
    ttl: parseInt(process.env.RATE_LIMIT_TTL ?? "60", 10),
    max: parseInt(process.env.RATE_LIMIT_MAX ?? "100", 10),
  },
  routing: {
    provider: process.env.ROUTING_PROVIDER ?? "osrm",
    baseUrl: process.env.ROUTING_BASE_URL || undefined,
  },
  mapTileUrl: process.env.MAP_TILE_URL ?? "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  wazeEnabled: (process.env.WAZE_ENABLED ?? "true") === "true",
  googleMapsEnabled: (process.env.GOOGLE_MAPS_ENABLED ?? "true") === "true",
  navigationConnectEnabled: (process.env.NAVIGATION_CONNECT_ENABLED ?? "false") === "true",
  tracking: {
    ttlSeconds: parseInt(process.env.TRACKING_TTL_SECONDS ?? "90", 10),
    intervalMovingMs: parseInt(process.env.TRACKING_INTERVAL_MOVING_MS ?? "4000", 10),
    intervalIdleMs: parseInt(process.env.TRACKING_INTERVAL_IDLE_MS ?? "15000", 10),
  },
});

import { plainToInstance } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, Max, Min, validateSync } from "class-validator";

class EnvironmentVariables {
  @IsIn(["development", "test", "production"])
  NODE_ENV!: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT!: number;

  @IsString()
  MONGODB_URI!: string;

  @IsString()
  REDIS_HOST!: string;

  @IsInt()
  REDIS_PORT!: number;

  @IsOptional()
  @IsString()
  REDIS_PASSWORD?: string;

  @IsString()
  RABBITMQ_URL!: string;

  @IsString()
  JWT_ACCESS_SECRET!: string;

  @IsString()
  JWT_REFRESH_SECRET!: string;

  @IsString()
  JWT_ACCESS_TTL!: string;

  @IsInt()
  JWT_REFRESH_TTL_DAYS!: number;

  @IsString()
  CORS_ORIGINS!: string;

  @IsString()
  UPLOAD_DIR!: string;

  @IsInt()
  MAX_UPLOAD_SIZE_BYTES!: number;

  @IsOptional()
  @IsString()
  FIREBASE_PROJECT_ID?: string;

  @IsOptional()
  @IsString()
  FIREBASE_CLIENT_EMAIL?: string;

  @IsOptional()
  @IsString()
  FIREBASE_PRIVATE_KEY?: string;

  @IsOptional()
  @IsString()
  MERCADOPAGO_ACCESS_TOKEN?: string;

  @IsInt()
  RATE_LIMIT_TTL!: number;

  @IsInt()
  RATE_LIMIT_MAX!: number;

  @IsOptional()
  @IsString()
  ROUTING_PROVIDER?: string;

  @IsOptional()
  @IsString()
  ROUTING_BASE_URL?: string;

  @IsOptional()
  @IsString()
  MAP_TILE_URL?: string;

  @IsOptional()
  @IsString()
  WAZE_ENABLED?: string;

  @IsOptional()
  @IsString()
  GOOGLE_MAPS_ENABLED?: string;

  @IsOptional()
  @IsString()
  NAVIGATION_CONNECT_ENABLED?: string;

  @IsOptional()
  @IsInt()
  TRACKING_TTL_SECONDS?: number;

  @IsOptional()
  @IsInt()
  TRACKING_INTERVAL_MOVING_MS?: number;

  @IsOptional()
  @IsInt()
  TRACKING_INTERVAL_IDLE_MS?: number;
}

export function validateEnv(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validatedConfig, { skipMissingProperties: false });

  if (errors.length > 0) {
    const messages = errors
      .map((error) => Object.values(error.constraints ?? {}).join(", "))
      .join("; ");
    throw new Error(`Configuração de ambiente inválida: ${messages}`);
  }

  if (
    validatedConfig.NODE_ENV === "production" &&
    (validatedConfig.JWT_ACCESS_SECRET.startsWith("dev_") ||
      validatedConfig.JWT_REFRESH_SECRET.startsWith("dev_") ||
      validatedConfig.JWT_ACCESS_SECRET.length < 32 ||
      validatedConfig.JWT_REFRESH_SECRET.length < 32)
  ) {
    throw new Error(
      "JWT_ACCESS_SECRET/JWT_REFRESH_SECRET inseguros para produção. Defina segredos fortes e únicos.",
    );
  }

  return validatedConfig;
}

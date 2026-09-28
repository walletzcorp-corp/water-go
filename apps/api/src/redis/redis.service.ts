import { Inject, Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Redis from "ioredis";
import { AppConfig } from "../config/configuration";
import { REDIS_CLIENT } from "./redis.constants";

export interface DriverLocationState {
  driverId: string;
  deliveryId: string;
  vehicleId: string;
  lat: number;
  lng: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
  timestamp: string;
}

const ACTIVE_DRIVERS_SET = "tracking:active-drivers";

function locationKey(driverId: string): string {
  return `driver:location:${driverId}`;
}

/**
 * Todas as operações são "melhor esforço": o Redis guarda apenas o estado
 * corrente de localização (otimização para a Central de Operações), nunca
 * a fonte de verdade (isso é o MongoDB, via RastreamentoService). Uma
 * falha de Redis nunca deve derrubar o registro de um ponto de GPS nem
 * qualquer outro fluxo principal — mesmo princípio já aplicado a
 * RabbitMQ/BullMQ neste projeto.
 */
@Injectable()
export class RedisService {
  private readonly logger = new Logger(RedisService.name);

  constructor(
    @Inject(REDIS_CLIENT) private readonly client: Redis,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  async setDriverLocation(state: DriverLocationState): Promise<void> {
    try {
      const ttl = this.configService.get("tracking", { infer: true }).ttlSeconds;
      const key = locationKey(state.driverId);
      await this.client
        .multi()
        .hset(key, {
          driverId: state.driverId,
          deliveryId: state.deliveryId,
          vehicleId: state.vehicleId,
          lat: state.lat,
          lng: state.lng,
          accuracy: state.accuracy ?? "",
          speed: state.speed ?? "",
          heading: state.heading ?? "",
          timestamp: state.timestamp,
        })
        .expire(key, ttl)
        .sadd(ACTIVE_DRIVERS_SET, state.driverId)
        .exec();
    } catch (err) {
      this.logger.warn(`Falha ao gravar localização no Redis (não bloqueia o fluxo): ${(err as Error).message}`);
    }
  }

  async getDriverLocation(driverId: string): Promise<DriverLocationState | null> {
    try {
      const raw = await this.client.hgetall(locationKey(driverId));
      if (!raw || !raw.driverId) return null;
      return {
        driverId: raw.driverId,
        deliveryId: raw.deliveryId,
        vehicleId: raw.vehicleId,
        lat: Number(raw.lat),
        lng: Number(raw.lng),
        accuracy: raw.accuracy ? Number(raw.accuracy) : undefined,
        speed: raw.speed ? Number(raw.speed) : undefined,
        heading: raw.heading ? Number(raw.heading) : undefined,
        timestamp: raw.timestamp,
      };
    } catch (err) {
      this.logger.warn(`Falha ao ler localização do Redis: ${(err as Error).message}`);
      return null;
    }
  }

  async listActiveDriverIds(): Promise<string[]> {
    try {
      return await this.client.smembers(ACTIVE_DRIVERS_SET);
    } catch (err) {
      this.logger.warn(`Falha ao listar frota ativa no Redis: ${(err as Error).message}`);
      return [];
    }
  }

  async listActiveDriverLocations(): Promise<DriverLocationState[]> {
    const ids = await this.listActiveDriverIds();
    if (ids.length === 0) return [];
    const results = await Promise.all(ids.map((id) => this.getDriverLocation(id)));
    return results.filter((r): r is DriverLocationState => r !== null);
  }

  async stopTracking(driverId: string): Promise<void> {
    try {
      await this.client.multi().srem(ACTIVE_DRIVERS_SET, driverId).del(locationKey(driverId)).exec();
    } catch (err) {
      this.logger.warn(`Falha ao encerrar tracking no Redis (não bloqueia o fluxo): ${(err as Error).message}`);
    }
  }
}

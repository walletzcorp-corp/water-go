import { Logger, Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import Redis from "ioredis";
import { AppConfig } from "../config/configuration";
import { RedisService } from "./redis.service";
import { REDIS_CLIENT } from "./redis.constants";

const logger = new Logger("RedisClient");

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: REDIS_CLIENT,
      inject: [ConfigService],
      useFactory: (configService: ConfigService<AppConfig, true>) => {
        const redis = configService.get("redis", { infer: true });
        const client = new Redis({
          host: redis.host,
          port: redis.port,
          password: redis.password,
          maxRetriesPerRequest: 1,
          // O estado de localização em tempo real (Redis) é uma otimização
          // operacional, não a fonte de verdade (isso é o MongoDB via
          // rastreamento_pontos). Sem Redis disponível, o tracking em tempo
          // real via Socket.IO continua funcionando normalmente — apenas a
          // consulta rápida de frota (Central de Operações) fica vazia.
          retryStrategy: (times) => (times > 3 ? null : Math.min(times * 500, 2000)),
          lazyConnect: false,
        });
        client.on("error", (err) => {
          logger.warn(`Redis indisponível (estado de frota em tempo real ficará vazio): ${err.message}`);
        });
        return client;
      },
    },
    RedisService,
  ],
  exports: [RedisService],
})
export class RedisModule {}

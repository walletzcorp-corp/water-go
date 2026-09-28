import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { MongooseModule } from "@nestjs/mongoose";
import { BullModule } from "@nestjs/bullmq";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import configuration, { AppConfig } from "./config/configuration";
import { validateEnv } from "./config/env.validation";
import { AllExceptionsFilter } from "./common/filters/all-exceptions.filter";
import { JwtAuthGuard } from "./common/guards/jwt-auth.guard";
import { RolesGuard } from "./common/guards/roles.guard";

import { HealthModule } from "./modules/health/health.module";
import { AuditModule } from "./modules/audit/audit.module";
import { UsersModule } from "./modules/users/users.module";
import { AuthModule } from "./modules/auth/auth.module";
import { ClientesModule } from "./modules/clientes/clientes.module";
import { FornecedoresModule } from "./modules/fornecedores/fornecedores.module";
import { MotoristasModule } from "./modules/motoristas/motoristas.module";
import { CaminhoesModule } from "./modules/caminhoes/caminhoes.module";
import { EnderecosModule } from "./modules/enderecos/enderecos.module";
import { PedidosModule } from "./modules/pedidos/pedidos.module";
import { CotacoesModule } from "./modules/cotacoes/cotacoes.module";
import { EntregasModule } from "./modules/entregas/entregas.module";
import { RastreamentoModule } from "./modules/rastreamento/rastreamento.module";
import { FotosModule } from "./modules/fotos/fotos.module";
import { AssinaturasModule } from "./modules/assinaturas/assinaturas.module";
import { OcorrenciasModule } from "./modules/ocorrencias/ocorrencias.module";
import { PagamentosModule } from "./modules/pagamentos/pagamentos.module";
import { NotificacoesModule } from "./modules/notificacoes/notificacoes.module";
import { AvaliacoesModule } from "./modules/avaliacoes/avaliacoes.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";
import { FinanceiroModule } from "./modules/financeiro/financeiro.module";
import { RealtimeModule } from "./realtime/realtime.module";
import { MessagingModule } from "./messaging/messaging.module";
import { StorageModule } from "./storage/storage.module";
import { RedisModule } from "./redis/redis.module";
import { RoutingModule } from "./modules/routing/routing.module";
import { TrackingModule } from "./modules/tracking/tracking.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateEnv,
      envFilePath: ["../../.env", ".env"],
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService<AppConfig, true>) => ({
        uri: configService.get("mongodbUri", { infer: true }),
      }),
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService<AppConfig, true>) => {
        const redis = configService.get("redis", { infer: true });
        return {
          connection: {
            host: redis.host,
            port: redis.port,
            password: redis.password,
            maxRetriesPerRequest: null,
          },
        };
      },
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService<AppConfig, true>) => {
        const rateLimit = configService.get("rateLimit", { infer: true });
        return [{ ttl: rateLimit.ttl * 1000, limit: rateLimit.max }];
      },
    }),

    StorageModule,
    RedisModule,
    RoutingModule,
    RealtimeModule,
    MessagingModule,

    HealthModule,
    AuditModule,
    UsersModule,
    AuthModule,
    ClientesModule,
    FornecedoresModule,
    MotoristasModule,
    CaminhoesModule,
    EnderecosModule,
    PedidosModule,
    CotacoesModule,
    EntregasModule,
    RastreamentoModule,
    TrackingModule,
    FotosModule,
    AssinaturasModule,
    OcorrenciasModule,
    NotificacoesModule,
    PagamentosModule,
    AvaliacoesModule,
    DashboardModule,
    FinanceiroModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}

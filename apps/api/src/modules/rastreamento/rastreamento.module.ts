import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { RastreamentoPonto, RastreamentoPontoSchema } from "./schemas/rastreamento-ponto.schema";
import { Entrega, EntregaSchema } from "../entregas/schemas/entrega.schema";
import { RastreamentoService } from "./rastreamento.service";
import { RastreamentoController } from "./rastreamento.controller";
import { MotoristasModule } from "../motoristas/motoristas.module";
import { RealtimeModule } from "../../realtime/realtime.module";
import { RedisModule } from "../../redis/redis.module";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: RastreamentoPonto.name, schema: RastreamentoPontoSchema },
      { name: Entrega.name, schema: EntregaSchema },
    ]),
    MotoristasModule,
    RealtimeModule,
    RedisModule,
  ],
  controllers: [RastreamentoController],
  providers: [RastreamentoService],
  exports: [RastreamentoService],
})
export class RastreamentoModule {}

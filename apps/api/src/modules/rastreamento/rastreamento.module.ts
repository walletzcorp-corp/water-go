import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { RastreamentoPonto, RastreamentoPontoSchema } from "./schemas/rastreamento-ponto.schema";
import { Entrega, EntregaSchema } from "../entregas/schemas/entrega.schema";
import { Pedido, PedidoSchema } from "../pedidos/schemas/pedido.schema";
import { Cliente, ClienteSchema } from "../clientes/schemas/cliente.schema";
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
      // Registrados diretamente (não os módulos inteiros) só para validar
      // propriedade de pedido/cliente em `assertLeituraAutorizada`, evitando
      // dependência circular com PedidosModule/ClientesModule.
      { name: Pedido.name, schema: PedidoSchema },
      { name: Cliente.name, schema: ClienteSchema },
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

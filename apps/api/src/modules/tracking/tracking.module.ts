import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { TrackingService } from "./tracking.service";
import { TrackingController } from "./tracking.controller";
import { Entrega, EntregaSchema } from "../entregas/schemas/entrega.schema";
import { Motorista, MotoristaSchema } from "../motoristas/schemas/motorista.schema";
import { User, UserSchema } from "../users/schemas/user.schema";
import { Caminhao, CaminhaoSchema } from "../caminhoes/schemas/caminhao.schema";
import { Pedido, PedidoSchema } from "../pedidos/schemas/pedido.schema";
import { Cliente, ClienteSchema } from "../clientes/schemas/cliente.schema";
import { Endereco, EnderecoSchema } from "../enderecos/schemas/endereco.schema";
import { RealtimeModule } from "../../realtime/realtime.module";
import { AuditModule } from "../audit/audit.module";
import { RastreamentoModule } from "../rastreamento/rastreamento.module";
import { RedisModule } from "../../redis/redis.module";
import { RoutingModule } from "../routing/routing.module";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Entrega.name, schema: EntregaSchema },
      { name: Motorista.name, schema: MotoristaSchema },
      { name: User.name, schema: UserSchema },
      { name: Caminhao.name, schema: CaminhaoSchema },
      { name: Pedido.name, schema: PedidoSchema },
      { name: Cliente.name, schema: ClienteSchema },
      { name: Endereco.name, schema: EnderecoSchema },
    ]),
    RealtimeModule,
    AuditModule,
    RastreamentoModule,
    RedisModule,
    RoutingModule,
  ],
  controllers: [TrackingController],
  providers: [TrackingService],
  exports: [TrackingService],
})
export class TrackingModule {}

import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Pedido, PedidoSchema } from "./schemas/pedido.schema";
import { PedidosService } from "./pedidos.service";
import { PedidosController } from "./pedidos.controller";
import { ClientesModule } from "../clientes/clientes.module";
import { EnderecosModule } from "../enderecos/enderecos.module";
import { AuditModule } from "../audit/audit.module";
import { RealtimeModule } from "../../realtime/realtime.module";

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Pedido.name, schema: PedidoSchema }]),
    ClientesModule,
    EnderecosModule,
    AuditModule,
    RealtimeModule,
  ],
  controllers: [PedidosController],
  providers: [PedidosService],
  exports: [PedidosService],
})
export class PedidosModule {}

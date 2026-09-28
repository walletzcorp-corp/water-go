import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { MongooseModule } from "@nestjs/mongoose";
import { RealtimeGateway } from "./realtime.gateway";
import { Pedido, PedidoSchema } from "../modules/pedidos/schemas/pedido.schema";
import { Entrega, EntregaSchema } from "../modules/entregas/schemas/entrega.schema";
import { Cliente, ClienteSchema } from "../modules/clientes/schemas/cliente.schema";
import { Motorista, MotoristaSchema } from "../modules/motoristas/schemas/motorista.schema";

@Module({
  imports: [
    JwtModule.register({}),
    // Registrados diretamente aqui (em vez de importar os módulos inteiros)
    // para permitir validar propriedade de pedido/entrega/motorista antes
    // de aceitar um socket.subscribe, sem criar dependência circular entre
    // RealtimeModule e os módulos de domínio que dependem de RealtimeGateway.
    MongooseModule.forFeature([
      { name: Pedido.name, schema: PedidoSchema },
      { name: Entrega.name, schema: EntregaSchema },
      { name: Cliente.name, schema: ClienteSchema },
      { name: Motorista.name, schema: MotoristaSchema },
    ]),
  ],
  providers: [RealtimeGateway],
  exports: [RealtimeGateway],
})
export class RealtimeModule {}

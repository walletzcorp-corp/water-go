import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Pagamento, PagamentoSchema } from "./schemas/pagamento.schema";
import { PagamentosService } from "./pagamentos.service";
import { PagamentosController } from "./pagamentos.controller";
import { PAYMENT_PROVIDER } from "./payment-provider";
import { MercadoPagoProvider } from "./mercadopago.provider";
import { PedidosModule } from "../pedidos/pedidos.module";
import { ClientesModule } from "../clientes/clientes.module";

@Module({
  imports: [MongooseModule.forFeature([{ name: Pagamento.name, schema: PagamentoSchema }]), PedidosModule, ClientesModule],
  controllers: [PagamentosController],
  providers: [PagamentosService, { provide: PAYMENT_PROVIDER, useClass: MercadoPagoProvider }],
  exports: [PagamentosService],
})
export class PagamentosModule {}

import { Module } from "@nestjs/common";
import { FinanceiroService } from "./financeiro.service";
import { FinanceiroController } from "./financeiro.controller";
import { PagamentosModule } from "../pagamentos/pagamentos.module";
import { PedidosModule } from "../pedidos/pedidos.module";

@Module({
  imports: [PagamentosModule, PedidosModule],
  controllers: [FinanceiroController],
  providers: [FinanceiroService],
})
export class FinanceiroModule {}

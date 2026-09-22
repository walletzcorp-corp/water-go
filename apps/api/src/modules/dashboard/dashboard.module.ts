import { Module } from "@nestjs/common";
import { DashboardService } from "./dashboard.service";
import { DashboardController } from "./dashboard.controller";
import { PedidosModule } from "../pedidos/pedidos.module";
import { FornecedoresModule } from "../fornecedores/fornecedores.module";
import { MotoristasModule } from "../motoristas/motoristas.module";
import { EntregasModule } from "../entregas/entregas.module";

@Module({
  imports: [PedidosModule, FornecedoresModule, MotoristasModule, EntregasModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}

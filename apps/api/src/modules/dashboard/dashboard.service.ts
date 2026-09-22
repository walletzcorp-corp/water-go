import { Injectable } from "@nestjs/common";
import { EntregaStatus, PedidoStatus } from "@watergo/contracts";
import { PedidosService } from "../pedidos/pedidos.service";
import { FornecedoresService } from "../fornecedores/fornecedores.service";
import { MotoristasService } from "../motoristas/motoristas.service";
import { EntregasService } from "../entregas/entregas.service";

@Injectable()
export class DashboardService {
  constructor(
    private readonly pedidosService: PedidosService,
    private readonly fornecedoresService: FornecedoresService,
    private readonly motoristasService: MotoristasService,
    private readonly entregasService: EntregasService,
  ) {}

  async resumoAdmin() {
    const [pedidosAbertos, pedidosEmAndamento, pedidosConcluidos, fornecedoresAtivos, motoristasAtivos] =
      await Promise.all([
        this.pedidosService.countByStatus(PedidoStatus.ABERTO),
        this.pedidosService.countEmAndamento(),
        this.pedidosService.countByStatus(PedidoStatus.CONCLUIDO),
        this.fornecedoresService.countAtivos(),
        this.motoristasService.countAtivos(),
      ]);

    return {
      pedidosAbertos,
      pedidosEmAndamento,
      entregasConcluidas: pedidosConcluidos,
      fornecedoresAtivos,
      motoristasAtivos,
    };
  }

  async resumoFornecedor(fornecedorId: string) {
    const entregas = await this.entregasService.listByFornecedor(fornecedorId);
    const emAndamento = entregas.filter(
      (e) => ![EntregaStatus.FINALIZADO, EntregaStatus.CANCELADO, EntregaStatus.RECUSADO].includes(e.status),
    ).length;
    const finalizadas = entregas.filter((e) => e.status === EntregaStatus.FINALIZADO).length;
    const motoristas = await this.motoristasService.listByEmpresa(fornecedorId);

    return {
      totalEntregas: entregas.length,
      entregasEmAndamento: emAndamento,
      entregasFinalizadas: finalizadas,
      motoristasAtivos: motoristas.filter((m) => m.status === "ATIVO").length,
    };
  }
}

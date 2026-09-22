import { Injectable } from "@nestjs/common";
import { PagamentosService } from "../pagamentos/pagamentos.service";
import { PedidosService } from "../pedidos/pedidos.service";

@Injectable()
export class FinanceiroService {
  constructor(
    private readonly pagamentosService: PagamentosService,
    private readonly pedidosService: PedidosService,
  ) {}

  async resumoAdmin() {
    const aprovados = await this.pagamentosService.somaAprovados();
    return {
      totalAprovado: aprovados.length > 0 ? aprovados[0].total : 0,
    };
  }

  async resumoFornecedor(fornecedorId: string) {
    const pedidos = await this.pedidosService.listByFornecedor(fornecedorId);
    const faturamento = pedidos.reduce((sum, p) => sum + (p.valor ?? 0), 0);
    return {
      totalPedidos: pedidos.length,
      faturamentoEstimado: faturamento,
    };
  }
}

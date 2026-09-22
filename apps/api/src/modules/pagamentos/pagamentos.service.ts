import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { PagamentoStatus } from "@watergo/contracts";
import { Pagamento, PagamentoDocument } from "./schemas/pagamento.schema";
import { CreatePagamentoDto } from "./dto/create-pagamento.dto";
import { PAYMENT_PROVIDER, PaymentProvider } from "./payment-provider";
import { PedidosService } from "../pedidos/pedidos.service";

@Injectable()
export class PagamentosService {
  constructor(
    @InjectModel(Pagamento.name) private readonly pagamentoModel: Model<PagamentoDocument>,
    @Inject(PAYMENT_PROVIDER) private readonly paymentProvider: PaymentProvider,
    private readonly pedidosService: PedidosService,
  ) {}

  async criar(pedidoId: string, clienteId: string, dto: CreatePagamentoDto): Promise<PagamentoDocument> {
    const pedido = await this.pedidosService.findOwnedByCliente(pedidoId, clienteId);
    if (!pedido.valor) {
      throw new ConflictException("Pedido ainda não possui valor definido");
    }

    const existing = await this.pagamentoModel.findOne({ pedidoId });
    if (existing) {
      throw new ConflictException("Já existe um pagamento registrado para este pedido");
    }

    if (!this.paymentProvider.isConfigured()) {
      return this.pagamentoModel.create({
        pedidoId,
        metodo: dto.metodo,
        valor: pedido.valor,
        status: PagamentoStatus.INDISPONIVEL,
        motivoIndisponivel: "Nenhum gateway de pagamento configurado neste ambiente",
      });
    }

    const resultado = await this.paymentProvider.charge(pedidoId, pedido.valor, dto.metodo);

    return this.pagamentoModel.create({
      pedidoId,
      metodo: dto.metodo,
      valor: pedido.valor,
      status: !resultado.disponivel
        ? PagamentoStatus.INDISPONIVEL
        : resultado.aprovado
          ? PagamentoStatus.APROVADO
          : PagamentoStatus.PROCESSANDO,
      gatewayReferencia: resultado.referenciaExterna ?? null,
      motivoIndisponivel: resultado.motivo ?? null,
    });
  }

  async findByPedido(pedidoId: string): Promise<PagamentoDocument> {
    const pagamento = await this.pagamentoModel.findOne({ pedidoId });
    if (!pagamento) {
      throw new NotFoundException("Pagamento não encontrado para este pedido");
    }
    return pagamento;
  }

  somaAprovados(): Promise<{ _id: null; total: number }[]> {
    return this.pagamentoModel.aggregate([
      { $match: { status: PagamentoStatus.APROVADO } },
      { $group: { _id: null, total: { $sum: "$valor" } } },
    ]);
  }
}

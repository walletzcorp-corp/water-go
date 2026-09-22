import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { PedidoStatus } from "@watergo/contracts";
import { Pedido, PedidoDocument } from "./schemas/pedido.schema";
import { CreatePedidoDto } from "./dto/create-pedido.dto";

@Injectable()
export class PedidosService {
  constructor(@InjectModel(Pedido.name) private readonly pedidoModel: Model<PedidoDocument>) {}

  create(clienteId: string, dto: CreatePedidoDto): Promise<PedidoDocument> {
    return this.pedidoModel.create({
      clienteId,
      enderecoId: dto.enderecoId,
      tipoAgua: dto.tipoAgua,
      quantidadeLitros: dto.quantidadeLitros,
      dataEntrega: new Date(dto.dataEntrega),
      observacoes: dto.observacoes ?? null,
      status: PedidoStatus.ABERTO,
    });
  }

  async findById(id: string): Promise<PedidoDocument> {
    const pedido = await this.pedidoModel.findById(id);
    if (!pedido) {
      throw new NotFoundException("Pedido não encontrado");
    }
    return pedido;
  }

  async findOwnedByCliente(id: string, clienteId: string): Promise<PedidoDocument> {
    const pedido = await this.findById(id);
    if (pedido.clienteId !== clienteId) {
      throw new ForbiddenException("Pedido não pertence a este cliente");
    }
    return pedido;
  }

  listByCliente(clienteId: string): Promise<PedidoDocument[]> {
    return this.pedidoModel.find({ clienteId }).sort({ createdAt: -1 });
  }

  listAbertos(): Promise<PedidoDocument[]> {
    return this.pedidoModel.find({ status: PedidoStatus.ABERTO }).sort({ createdAt: -1 });
  }

  listByFornecedor(fornecedorId: string): Promise<PedidoDocument[]> {
    return this.pedidoModel.find({ fornecedorSelecionadoId: fornecedorId }).sort({ createdAt: -1 });
  }

  list(): Promise<PedidoDocument[]> {
    return this.pedidoModel.find().sort({ createdAt: -1 });
  }

  /**
   * Transição atômica ABERTO -> COTACAO_SELECIONADA.
   * Usa findOneAndUpdate com precondição de status para evitar race
   * condition quando duas cotações são selecionadas concorrentemente.
   */
  async marcarCotacaoSelecionada(
    pedidoId: string,
    cotacaoId: string,
    fornecedorId: string,
    valor: number,
  ): Promise<PedidoDocument> {
    const pedido = await this.pedidoModel.findOneAndUpdate(
      { _id: pedidoId, status: PedidoStatus.ABERTO },
      {
        status: PedidoStatus.COTACAO_SELECIONADA,
        cotacaoSelecionadaId: cotacaoId,
        fornecedorSelecionadoId: fornecedorId,
        valor,
      },
      { new: true },
    );
    if (!pedido) {
      throw new ConflictException("Este pedido já possui uma cotação selecionada ou não está mais aberto");
    }
    return pedido;
  }

  async confirmar(pedidoId: string, fornecedorId: string): Promise<PedidoDocument> {
    const pedido = await this.pedidoModel.findOneAndUpdate(
      { _id: pedidoId, status: PedidoStatus.COTACAO_SELECIONADA, fornecedorSelecionadoId: fornecedorId },
      { status: PedidoStatus.CONFIRMADO },
      { new: true },
    );
    if (!pedido) {
      throw new ConflictException("Pedido não está aguardando confirmação deste fornecedor");
    }
    return pedido;
  }

  async marcarEmEntrega(pedidoId: string): Promise<void> {
    await this.pedidoModel.updateOne({ _id: pedidoId }, { status: PedidoStatus.EM_ENTREGA });
  }

  async marcarConcluido(pedidoId: string): Promise<void> {
    await this.pedidoModel.updateOne({ _id: pedidoId }, { status: PedidoStatus.CONCLUIDO });
  }

  async cancelar(pedidoId: string, clienteId: string): Promise<PedidoDocument> {
    const pedido = await this.pedidoModel.findOneAndUpdate(
      { _id: pedidoId, clienteId, status: PedidoStatus.ABERTO },
      { status: PedidoStatus.CANCELADO },
      { new: true },
    );
    if (!pedido) {
      throw new ConflictException("Pedido não pode mais ser cancelado");
    }
    return pedido;
  }

  countByStatus(status: PedidoStatus): Promise<number> {
    return this.pedidoModel.countDocuments({ status });
  }

  countEmAndamento(): Promise<number> {
    return this.pedidoModel.countDocuments({
      status: { $in: [PedidoStatus.COTACAO_SELECIONADA, PedidoStatus.CONFIRMADO, PedidoStatus.EM_ENTREGA] },
    });
  }
}

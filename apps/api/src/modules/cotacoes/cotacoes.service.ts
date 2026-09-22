import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { CotacaoStatus, NotificacaoTipo, PedidoStatus, SocketEvent, roomFornecedor, roomPedido } from "@watergo/contracts";
import { Cotacao, CotacaoDocument } from "./schemas/cotacao.schema";
import { CreateCotacaoDto, UpdateCotacaoDto } from "./dto/cotacao.dto";
import { PedidosService } from "../pedidos/pedidos.service";
import { NotificacoesService } from "../notificacoes/notificacoes.service";
import { RealtimeGateway } from "../../realtime/realtime.gateway";
import { ClientesService } from "../clientes/clientes.service";
import { FornecedoresService } from "../fornecedores/fornecedores.service";

@Injectable()
export class CotacoesService {
  constructor(
    @InjectModel(Cotacao.name) private readonly cotacaoModel: Model<CotacaoDocument>,
    private readonly pedidosService: PedidosService,
    private readonly notificacoesService: NotificacoesService,
    private readonly realtimeGateway: RealtimeGateway,
    private readonly clientesService: ClientesService,
    private readonly fornecedoresService: FornecedoresService,
  ) {}

  async create(pedidoId: string, fornecedorId: string, dto: CreateCotacaoDto): Promise<CotacaoDocument> {
    const pedido = await this.pedidosService.findById(pedidoId);
    if (pedido.status !== PedidoStatus.ABERTO) {
      throw new ConflictException("Este pedido não está mais recebendo cotações");
    }

    const existing = await this.cotacaoModel.findOne({ pedidoId, fornecedorId });
    let cotacao: CotacaoDocument;
    if (existing) {
      if (existing.status === CotacaoStatus.RETIRADA || existing.status === CotacaoStatus.RECUSADA) {
        existing.preco = dto.preco;
        existing.previsaoEntrega = new Date(dto.previsaoEntrega);
        existing.mensagem = dto.mensagem ?? null;
        existing.status = CotacaoStatus.ENVIADA;
        cotacao = await existing.save();
      } else {
        throw new ConflictException("Já existe uma cotação ativa para este pedido. Utilize a atualização.");
      }
    } else {
      cotacao = await this.cotacaoModel.create({
        pedidoId,
        fornecedorId,
        preco: dto.preco,
        previsaoEntrega: new Date(dto.previsaoEntrega),
        mensagem: dto.mensagem ?? null,
        status: CotacaoStatus.ENVIADA,
      });
    }

    const cliente = await this.clientesService.findById(pedido.clienteId);
    if (cliente) {
      await this.notificacoesService.notify({
        usuarioId: cliente.userId,
        tipo: NotificacaoTipo.COTACAO_CRIADA,
        titulo: "Nova cotação recebida",
        mensagem: `Você recebeu uma nova cotação de R$ ${dto.preco.toFixed(2)} para seu pedido`,
        metadata: { pedidoId, cotacaoId: cotacao._id.toString() },
      });
    }

    this.realtimeGateway.emitToRoom(roomPedido(pedidoId), SocketEvent.COTACAO_CRIADA, {
      id: cotacao._id.toString(),
      pedidoId,
      fornecedorId,
      preco: cotacao.preco,
    });

    return cotacao;
  }

  async update(id: string, fornecedorId: string, dto: UpdateCotacaoDto): Promise<CotacaoDocument> {
    const cotacao = await this.findOwned(id, fornecedorId);
    const pedido = await this.pedidosService.findById(cotacao.pedidoId);
    if (pedido.status !== PedidoStatus.ABERTO) {
      throw new ConflictException("Este pedido não está mais recebendo alterações de cotação");
    }
    if (dto.preco !== undefined) cotacao.preco = dto.preco;
    if (dto.previsaoEntrega !== undefined) cotacao.previsaoEntrega = new Date(dto.previsaoEntrega);
    if (dto.mensagem !== undefined) cotacao.mensagem = dto.mensagem;
    cotacao.status = CotacaoStatus.ATUALIZADA;
    return cotacao.save();
  }

  async retirar(id: string, fornecedorId: string): Promise<CotacaoDocument> {
    const cotacao = await this.findOwned(id, fornecedorId);
    const pedido = await this.pedidosService.findById(cotacao.pedidoId);
    if (pedido.status !== PedidoStatus.ABERTO) {
      throw new ConflictException("Não é possível retirar cotação de pedido já decidido");
    }
    cotacao.status = CotacaoStatus.RETIRADA;
    return cotacao.save();
  }

  async listByPedido(pedidoId: string): Promise<CotacaoDocument[]> {
    return this.cotacaoModel
      .find({ pedidoId, status: { $ne: CotacaoStatus.RETIRADA } })
      .sort({ createdAt: 1 });
  }

  listByFornecedor(fornecedorId: string): Promise<CotacaoDocument[]> {
    return this.cotacaoModel.find({ fornecedorId }).sort({ createdAt: -1 });
  }

  private async findOwned(id: string, fornecedorId: string): Promise<CotacaoDocument> {
    const cotacao = await this.cotacaoModel.findById(id);
    if (!cotacao) {
      throw new NotFoundException("Cotação não encontrada");
    }
    if (cotacao.fornecedorId !== fornecedorId) {
      throw new ForbiddenException("Cotação não pertence a este fornecedor");
    }
    return cotacao;
  }

  /**
   * Seleção de cotação pelo cliente. A atomicidade contra seleção
   * concorrente é garantida em PedidosService.marcarCotacaoSelecionada,
   * que só transiciona o pedido se ele ainda estiver ABERTO.
   */
  async selecionar(pedidoId: string, cotacaoId: string, clienteId: string): Promise<CotacaoDocument> {
    const pedido = await this.pedidosService.findOwnedByCliente(pedidoId, clienteId);
    const cotacao = await this.cotacaoModel.findById(cotacaoId);
    if (!cotacao || cotacao.pedidoId !== pedidoId) {
      throw new NotFoundException("Cotação não encontrada para este pedido");
    }
    if (cotacao.status !== CotacaoStatus.ENVIADA && cotacao.status !== CotacaoStatus.ATUALIZADA) {
      throw new ConflictException("Esta cotação não está mais disponível para seleção");
    }

    await this.pedidosService.marcarCotacaoSelecionada(
      pedido._id.toString(),
      cotacao._id.toString(),
      cotacao.fornecedorId,
      cotacao.preco,
    );

    cotacao.status = CotacaoStatus.SELECIONADA;
    await cotacao.save();

    await this.cotacaoModel.updateMany(
      { pedidoId, _id: { $ne: cotacaoId }, status: { $in: [CotacaoStatus.ENVIADA, CotacaoStatus.ATUALIZADA] } },
      { status: CotacaoStatus.RECUSADA },
    );

    const fornecedor = await this.fornecedoresService.findById(cotacao.fornecedorId);
    await this.notificacoesService.notify({
      usuarioId: fornecedor.userId,
      tipo: NotificacaoTipo.COTACAO_SELECIONADA,
      titulo: "Sua cotação foi selecionada!",
      mensagem: "Um cliente selecionou sua cotação. Confirme o atendimento para prosseguir.",
      metadata: { pedidoId, cotacaoId },
    });

    this.realtimeGateway.emitToRoom(roomFornecedor(cotacao.fornecedorId), SocketEvent.COTACAO_SELECIONADA, {
      pedidoId,
      cotacaoId,
    });

    return cotacao;
  }
}

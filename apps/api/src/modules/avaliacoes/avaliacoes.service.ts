import { ConflictException, Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { EntregaStatus } from "@watergo/contracts";
import { Avaliacao, AvaliacaoDocument } from "./schemas/avaliacao.schema";
import { CreateAvaliacaoDto } from "./dto/create-avaliacao.dto";
import { EntregasService } from "../entregas/entregas.service";
import { PedidosService } from "../pedidos/pedidos.service";

@Injectable()
export class AvaliacoesService {
  constructor(
    @InjectModel(Avaliacao.name) private readonly avaliacaoModel: Model<AvaliacaoDocument>,
    private readonly entregasService: EntregasService,
    private readonly pedidosService: PedidosService,
  ) {}

  async criar(entregaId: string, clienteId: string, dto: CreateAvaliacaoDto): Promise<AvaliacaoDocument> {
    const entrega = await this.entregasService.findById(entregaId);
    if (entrega.status !== EntregaStatus.FINALIZADO) {
      throw new ConflictException("Só é possível avaliar entregas finalizadas");
    }
    const pedido = await this.pedidosService.findOwnedByCliente(entrega.pedidoId, clienteId);

    const existing = await this.avaliacaoModel.findOne({ entregaId });
    if (existing) {
      throw new ConflictException("Esta entrega já foi avaliada");
    }

    return this.avaliacaoModel.create({
      entregaId,
      clienteId,
      fornecedorId: pedido.fornecedorSelecionadoId,
      nota: dto.nota,
      comentario: dto.comentario ?? null,
    });
  }

  async findByEntrega(entregaId: string): Promise<AvaliacaoDocument | null> {
    return this.avaliacaoModel.findOne({ entregaId });
  }

  listByFornecedor(fornecedorId: string): Promise<AvaliacaoDocument[]> {
    return this.avaliacaoModel.find({ fornecedorId }).sort({ createdAt: -1 });
  }

  async mediaFornecedor(fornecedorId: string): Promise<number | null> {
    const result = await this.avaliacaoModel.aggregate([
      { $match: { fornecedorId } },
      { $group: { _id: null, media: { $avg: "$nota" } } },
    ]);
    return result.length > 0 ? Number(result[0].media.toFixed(2)) : null;
  }
}

import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { GPS_MIN_INTERVAL_MS } from "@watergo/config";
import { EntregaStatus, SocketEvent, roomEntrega, roomPedido } from "@watergo/contracts";
import { RastreamentoPonto, RastreamentoPontoDocument } from "./schemas/rastreamento-ponto.schema";
import { Entrega, EntregaDocument } from "../entregas/schemas/entrega.schema";
import { RegistrarPontoDto } from "./dto/registrar-ponto.dto";
import { RealtimeGateway } from "../../realtime/realtime.gateway";

@Injectable()
export class RastreamentoService {
  constructor(
    @InjectModel(RastreamentoPonto.name) private readonly pontoModel: Model<RastreamentoPontoDocument>,
    @InjectModel(Entrega.name) private readonly entregaModel: Model<EntregaDocument>,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async registrar(entregaId: string, motoristaId: string, dto: RegistrarPontoDto): Promise<{ persisted: boolean }> {
    const entrega = await this.entregaModel.findById(entregaId);
    if (!entrega) {
      throw new NotFoundException("Entrega não encontrada");
    }
    if (entrega.motoristaId !== motoristaId) {
      throw new ForbiddenException("Entrega não pertence a este motorista");
    }
    if (entrega.status !== EntregaStatus.EM_DESLOCAMENTO) {
      // localização só é aceita durante operação ativa (em deslocamento)
      return { persisted: false };
    }

    const ultimo = await this.pontoModel.findOne({ entregaId }).sort({ dataHora: -1 });
    const agora = new Date(dto.timestamp);
    const deveGravar = !ultimo || agora.getTime() - ultimo.dataHora.getTime() >= GPS_MIN_INTERVAL_MS;

    if (deveGravar) {
      await this.pontoModel.create({
        entregaId,
        motoristaId,
        latitude: dto.latitude,
        longitude: dto.longitude,
        velocidade: dto.velocidade ?? null,
        dataHora: agora,
      });
    }

    const payload = {
      entregaId,
      motoristaId,
      latitude: dto.latitude,
      longitude: dto.longitude,
      velocidade: dto.velocidade ?? null,
      timestamp: dto.timestamp,
    };
    this.realtimeGateway.emitToRoom(roomEntrega(entregaId), SocketEvent.MOTORISTA_LOCATION, payload);
    this.realtimeGateway.emitToRoom(roomPedido(entrega.pedidoId), SocketEvent.MOTORISTA_LOCATION, payload);

    return { persisted: deveGravar };
  }

  listByEntrega(entregaId: string, limit = 500): Promise<RastreamentoPontoDocument[]> {
    return this.pontoModel.find({ entregaId }).sort({ dataHora: 1 }).limit(limit);
  }

  async ultimaPosicao(entregaId: string): Promise<RastreamentoPontoDocument | null> {
    return this.pontoModel.findOne({ entregaId }).sort({ dataHora: -1 });
  }
}

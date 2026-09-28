import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { GPS_MIN_INTERVAL_MS } from "@watergo/config";
import { EntregaStatus, JwtPayload, Role, SocketEvent, roomEntrega, roomFornecedor, roomPedido } from "@watergo/contracts";
import { RastreamentoPonto, RastreamentoPontoDocument } from "./schemas/rastreamento-ponto.schema";
import { Entrega, EntregaDocument } from "../entregas/schemas/entrega.schema";
import { Pedido, PedidoDocument } from "../pedidos/schemas/pedido.schema";
import { Cliente, ClienteDocument } from "../clientes/schemas/cliente.schema";
import { RegistrarPontoDto } from "./dto/registrar-ponto.dto";
import { RealtimeGateway } from "../../realtime/realtime.gateway";
import { RedisService } from "../../redis/redis.service";
import { MotoristasService } from "../motoristas/motoristas.service";

@Injectable()
export class RastreamentoService {
  constructor(
    @InjectModel(RastreamentoPonto.name) private readonly pontoModel: Model<RastreamentoPontoDocument>,
    @InjectModel(Entrega.name) private readonly entregaModel: Model<EntregaDocument>,
    @InjectModel(Pedido.name) private readonly pedidoModel: Model<PedidoDocument>,
    @InjectModel(Cliente.name) private readonly clienteModel: Model<ClienteDocument>,
    private readonly realtimeGateway: RealtimeGateway,
    private readonly redisService: RedisService,
    private readonly motoristasService: MotoristasService,
  ) {}

  /** Mesma exigência de RealtimeGateway/EntregasService: nunca confiar no ID da URL. */
  async assertLeituraAutorizada(entregaId: string, actor: JwtPayload): Promise<EntregaDocument> {
    const entrega = await this.entregaModel.findById(entregaId);
    if (!entrega) {
      throw new NotFoundException("Entrega não encontrada");
    }
    if (actor.role === Role.ADMIN) return entrega;
    if (actor.role === Role.FORNECEDOR) {
      if (actor.fornecedorId === entrega.fornecedorId) return entrega;
      throw new ForbiddenException("Entrega não pertence à sua empresa");
    }
    if (actor.role === Role.MOTORISTA) {
      const motorista = await this.motoristasService.findByUserId(actor.sub);
      if (motorista._id.toString() === entrega.motoristaId) return entrega;
      throw new ForbiddenException("Entrega não pertence a este motorista");
    }
    if (actor.role === Role.CLIENTE) {
      const [pedido, cliente] = await Promise.all([
        this.pedidoModel.findById(entrega.pedidoId),
        this.clienteModel.findOne({ userId: actor.sub }),
      ]);
      if (pedido && cliente && cliente._id.toString() === pedido.clienteId) return entrega;
      throw new ForbiddenException("Entrega não pertence a este cliente");
    }
    throw new ForbiddenException("Sem permissão para acessar esta entrega");
  }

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
        accuracy: dto.accuracy ?? null,
        altitude: dto.altitude ?? null,
        heading: dto.heading ?? null,
        dataHora: agora,
      });
    }

    // Redis guarda somente a posição corrente (fonte rápida para a Central
    // de Operações/frota), independente da política de amostragem do Mongo.
    await this.redisService.setDriverLocation({
      driverId: motoristaId,
      deliveryId: entregaId,
      vehicleId: entrega.caminhaoId,
      lat: dto.latitude,
      lng: dto.longitude,
      accuracy: dto.accuracy,
      speed: dto.velocidade,
      heading: dto.heading,
      timestamp: dto.timestamp,
    });

    const payload = {
      entregaId,
      motoristaId,
      latitude: dto.latitude,
      longitude: dto.longitude,
      velocidade: dto.velocidade ?? null,
      accuracy: dto.accuracy ?? null,
      heading: dto.heading ?? null,
      timestamp: dto.timestamp,
    };
    this.realtimeGateway.emitToRoom(roomEntrega(entregaId), SocketEvent.MOTORISTA_LOCATION, payload);
    this.realtimeGateway.emitToRoom(roomPedido(entrega.pedidoId), SocketEvent.MOTORISTA_LOCATION, payload);
    this.realtimeGateway.emitToRoom("admin:operations", SocketEvent.DRIVER_LOCATION_UPDATED, {
      ...payload,
      driverId: motoristaId,
      vehicleId: entrega.caminhaoId,
    });
    this.realtimeGateway.emitToRoom(roomFornecedor(entrega.fornecedorId), SocketEvent.DRIVER_LOCATION_UPDATED, {
      ...payload,
      driverId: motoristaId,
      vehicleId: entrega.caminhaoId,
    });

    return { persisted: deveGravar };
  }

  listByEntrega(entregaId: string, limit = 500): Promise<RastreamentoPontoDocument[]> {
    return this.pontoModel.find({ entregaId }).sort({ dataHora: 1 }).limit(limit);
  }

  async ultimaPosicao(entregaId: string): Promise<RastreamentoPontoDocument | null> {
    return this.pontoModel.findOne({ entregaId }).sort({ dataHora: -1 });
  }
}

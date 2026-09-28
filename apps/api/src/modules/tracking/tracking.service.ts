import { ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { ConfigService } from "@nestjs/config";
import { Model } from "mongoose";
import { EntregaStatus, Role, SocketEvent, roomFornecedor } from "@watergo/contracts";
import { AppConfig } from "../../config/configuration";
import { RedisService, DriverLocationState } from "../../redis/redis.service";
import { RealtimeGateway } from "../../realtime/realtime.gateway";
import { AuditService } from "../audit/audit.service";
import { ROUTING_PROVIDER, RoutingProvider } from "../routing/routing-provider.interface";
import { isLocationStale } from "./domain/tracking-status.util";
import { Entrega, EntregaDocument } from "../entregas/schemas/entrega.schema";
import { Motorista, MotoristaDocument } from "../motoristas/schemas/motorista.schema";
import { User, UserDocument } from "../users/schemas/user.schema";
import { Caminhao, CaminhaoDocument } from "../caminhoes/schemas/caminhao.schema";
import { Pedido, PedidoDocument } from "../pedidos/schemas/pedido.schema";
import { Cliente, ClienteDocument } from "../clientes/schemas/cliente.schema";
import { Endereco, EnderecoDocument } from "../enderecos/schemas/endereco.schema";

export interface FleetDriverView {
  driverId: string;
  driverName: string;
  connectionStatus: "ONLINE" | "STALE";
  operationalStatus: string;
  lat: number;
  lng: number;
  speed?: number;
  heading?: number;
  lastUpdatedAt: string;
  vehicle: { id: string; placa: string; modelo: string } | null;
  delivery: {
    id: string;
    clienteNome: string;
    tipoAgua: string;
    quantidadeLitros: number;
    destino: { lat: number; lng: number } | null;
  } | null;
}

interface AuthContext {
  role: Role;
  fornecedorId?: string;
  sub?: string;
}

@Injectable()
export class TrackingService {
  constructor(
    private readonly redisService: RedisService,
    private readonly realtimeGateway: RealtimeGateway,
    private readonly auditService: AuditService,
    private readonly configService: ConfigService<AppConfig, true>,
    @Inject(ROUTING_PROVIDER) private readonly routingProvider: RoutingProvider,
    @InjectModel(Entrega.name) private readonly entregaModel: Model<EntregaDocument>,
    @InjectModel(Motorista.name) private readonly motoristaModel: Model<MotoristaDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Caminhao.name) private readonly caminhaoModel: Model<CaminhaoDocument>,
    @InjectModel(Pedido.name) private readonly pedidoModel: Model<PedidoDocument>,
    @InjectModel(Cliente.name) private readonly clienteModel: Model<ClienteDocument>,
    @InjectModel(Endereco.name) private readonly enderecoModel: Model<EnderecoDocument>,
  ) {}

  /** Chamado pelo domínio de entregas quando o motorista inicia o deslocamento. */
  async iniciar(entrega: EntregaDocument): Promise<void> {
    this.realtimeGateway.emitToRoom("admin:operations", SocketEvent.DRIVER_TRACKING_STARTED, {
      driverId: entrega.motoristaId,
      deliveryId: entrega._id.toString(),
    });
    this.realtimeGateway.emitToRoom(roomFornecedor(entrega.fornecedorId), SocketEvent.DRIVER_TRACKING_STARTED, {
      driverId: entrega.motoristaId,
      deliveryId: entrega._id.toString(),
    });
    await this.auditService.record({
      usuarioId: entrega.motoristaId,
      acao: "tracking.iniciar",
      entidade: "Entrega",
      entidadeId: entrega._id.toString(),
    });
  }

  /** Chamado pelo domínio de entregas quando a entrega finaliza/cancela. */
  async parar(entrega: EntregaDocument): Promise<void> {
    await this.redisService.stopTracking(entrega.motoristaId);
    this.realtimeGateway.emitToRoom("admin:operations", SocketEvent.DRIVER_TRACKING_STOPPED, {
      driverId: entrega.motoristaId,
      deliveryId: entrega._id.toString(),
    });
    this.realtimeGateway.emitToRoom(roomFornecedor(entrega.fornecedorId), SocketEvent.DRIVER_TRACKING_STOPPED, {
      driverId: entrega.motoristaId,
      deliveryId: entrega._id.toString(),
    });
    await this.auditService.record({
      usuarioId: entrega.motoristaId,
      acao: "tracking.parar",
      entidade: "Entrega",
      entidadeId: entrega._id.toString(),
    });
  }

  async listarFrotaAtiva(actor: AuthContext): Promise<FleetDriverView[]> {
    const posicoes = await this.redisService.listActiveDriverLocations();
    if (posicoes.length === 0) return [];

    const relevantes =
      actor.role === Role.ADMIN
        ? posicoes
        : actor.role === Role.FORNECEDOR
          ? await this.filtrarPorFornecedor(posicoes, actor.fornecedorId as string)
          : [];

    return Promise.all(relevantes.map((p) => this.montarView(p)));
  }

  async obterMotorista(driverId: string, actor: AuthContext): Promise<FleetDriverView> {
    const posicao = await this.redisService.getDriverLocation(driverId);
    if (!posicao) {
      throw new NotFoundException("Motorista sem rastreamento ativo");
    }
    if (actor.role === Role.FORNECEDOR) {
      const entrega = await this.entregaModel.findById(posicao.deliveryId).select("fornecedorId");
      if (!entrega || entrega.fornecedorId !== actor.fornecedorId) {
        throw new ForbiddenException("Motorista não pertence à sua empresa");
      }
    } else if (actor.role !== Role.ADMIN) {
      throw new ForbiddenException("Sem permissão para consultar a frota");
    }
    return this.montarView(posicao);
  }

  private async filtrarPorFornecedor(
    posicoes: DriverLocationState[],
    fornecedorId: string,
  ): Promise<DriverLocationState[]> {
    const entregaIds = posicoes.map((p) => p.deliveryId);
    const entregas = await this.entregaModel
      .find({ _id: { $in: entregaIds }, fornecedorId })
      .select("_id");
    const permitidos = new Set(entregas.map((e) => e._id.toString()));
    return posicoes.filter((p) => permitidos.has(p.deliveryId));
  }

  private async montarView(posicao: DriverLocationState): Promise<FleetDriverView> {
    const ttl = this.configService.get("tracking", { infer: true }).ttlSeconds;
    const stale = isLocationStale(posicao.timestamp, ttl);

    const motorista = await this.motoristaModel.findById(posicao.driverId);
    const user = motorista ? await this.userModel.findById(motorista.userId) : null;
    const caminhao = await this.caminhaoModel.findById(posicao.vehicleId);
    const entrega = await this.entregaModel.findById(posicao.deliveryId);

    let delivery: FleetDriverView["delivery"] = null;
    if (entrega) {
      const pedido = await this.pedidoModel.findById(entrega.pedidoId);
      const cliente = pedido ? await this.clienteModel.findById(pedido.clienteId) : null;
      const clienteUser = cliente ? await this.userModel.findById(cliente.userId) : null;
      const endereco = await this.enderecoModel.findById(entrega.enderecoId);

      delivery = {
        id: entrega._id.toString(),
        clienteNome: clienteUser?.nome ?? "-",
        tipoAgua: pedido?.tipoAgua ?? "-",
        quantidadeLitros: pedido?.quantidadeLitros ?? 0,
        destino:
          endereco?.latitude != null && endereco?.longitude != null
            ? { lat: endereco.latitude, lng: endereco.longitude }
            : null,
      };
    }

    return {
      driverId: posicao.driverId,
      driverName: user?.nome ?? "-",
      connectionStatus: stale ? "STALE" : "ONLINE",
      operationalStatus: entrega?.status ?? EntregaStatus.EM_DESLOCAMENTO,
      lat: posicao.lat,
      lng: posicao.lng,
      speed: posicao.speed,
      heading: posicao.heading,
      lastUpdatedAt: posicao.timestamp,
      vehicle: caminhao ? { id: caminhao._id.toString(), placa: caminhao.placa, modelo: caminhao.modelo } : null,
      delivery,
    };
  }

  async estimarChegada(
    driverId: string,
    actor: AuthContext & { sub: string },
  ): Promise<{ distanceMeters: number; durationSeconds: number; routed: boolean } | null> {
    const posicao = await this.redisService.getDriverLocation(driverId);
    if (!posicao) return null;
    const entrega = await this.entregaModel.findById(posicao.deliveryId);
    if (!entrega) return null;

    await this.assertLeituraAutorizada(entrega, actor);

    const endereco = await this.enderecoModel.findById(entrega.enderecoId);
    if (!endereco || endereco.latitude == null || endereco.longitude == null) return null;

    return this.routingProvider.estimate(
      { lat: posicao.lat, lng: posicao.lng },
      { lat: endereco.latitude, lng: endereco.longitude },
    );
  }

  /** Mesma exigência de RealtimeGateway/EntregasService/RastreamentoService. */
  private async assertLeituraAutorizada(entrega: EntregaDocument, actor: AuthContext & { sub: string }): Promise<void> {
    if (actor.role === Role.ADMIN) return;
    if (actor.role === Role.FORNECEDOR) {
      if (actor.fornecedorId === entrega.fornecedorId) return;
      throw new ForbiddenException("Entrega não pertence à sua empresa");
    }
    if (actor.role === Role.CLIENTE) {
      const pedido = await this.pedidoModel.findById(entrega.pedidoId);
      const cliente = await this.clienteModel.findOne({ userId: actor.sub });
      if (pedido && cliente && cliente._id.toString() === pedido.clienteId) return;
      throw new ForbiddenException("Entrega não pertence a este cliente");
    }
    throw new ForbiddenException("Sem permissão para acessar esta entrega");
  }
}

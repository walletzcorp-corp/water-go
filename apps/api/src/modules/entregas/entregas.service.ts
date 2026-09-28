import { ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import {
  CaminhaoStatus,
  EntregaStatus,
  JwtPayload,
  NotificacaoTipo,
  PedidoStatus,
  Role,
  SocketEvent,
  roomEntrega,
  roomPedido,
} from "@watergo/contracts";
import { CHEGADA_RAIO_METROS_ALERTA } from "@watergo/config";
import { Entrega, EntregaDocument } from "./schemas/entrega.schema";
import { Assinatura, AssinaturaDocument } from "../assinaturas/schemas/assinatura.schema";
import { CreateEntregaDto, TransicaoEntregaDto } from "./dto/entrega.dto";
import { EntregaStateMachineService } from "./domain/entrega-state-machine.service";
import { PedidosService } from "../pedidos/pedidos.service";
import { CaminhoesService } from "../caminhoes/caminhoes.service";
import { MotoristasService } from "../motoristas/motoristas.service";
import { ClientesService } from "../clientes/clientes.service";
import { EnderecosService } from "../enderecos/enderecos.service";
import { NotificacoesService } from "../notificacoes/notificacoes.service";
import { RealtimeGateway } from "../../realtime/realtime.gateway";
import { MotoristaStatus } from "../motoristas/schemas/motorista.schema";
import { TrackingService } from "../tracking/tracking.service";

function distanciaMetros(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

@Injectable()
export class EntregasService {
  private readonly logger = new Logger("EntregasService");

  constructor(
    @InjectModel(Entrega.name) private readonly entregaModel: Model<EntregaDocument>,
    @InjectModel(Assinatura.name) private readonly assinaturaModel: Model<AssinaturaDocument>,
    private readonly pedidosService: PedidosService,
    private readonly caminhoesService: CaminhoesService,
    private readonly motoristasService: MotoristasService,
    private readonly clientesService: ClientesService,
    private readonly enderecosService: EnderecosService,
    private readonly notificacoesService: NotificacoesService,
    private readonly realtimeGateway: RealtimeGateway,
    private readonly stateMachine: EntregaStateMachineService,
    private readonly trackingService: TrackingService,
  ) {}

  async create(pedidoId: string, fornecedorId: string, dto: CreateEntregaDto): Promise<EntregaDocument> {
    const pedido = await this.pedidosService.findById(pedidoId);
    if (pedido.status !== PedidoStatus.CONFIRMADO || pedido.fornecedorSelecionadoId !== fornecedorId) {
      throw new ConflictException("Pedido não está confirmado para este fornecedor");
    }

    const existing = await this.entregaModel.findOne({ pedidoId });
    if (existing) {
      throw new ConflictException("Já existe uma entrega para este pedido");
    }

    const caminhao = await this.caminhoesService.findById(dto.caminhaoId);
    if (caminhao.empresaId !== fornecedorId) {
      throw new ForbiddenException("Caminhão não pertence à sua empresa");
    }
    if (caminhao.status !== CaminhaoStatus.DISPONIVEL) {
      throw new ConflictException("Caminhão não está disponível");
    }

    const motorista = await this.motoristasService.findById(dto.motoristaId);
    if (motorista.empresaId !== fornecedorId) {
      throw new ForbiddenException("Motorista não pertence à sua empresa");
    }
    if (motorista.status !== MotoristaStatus.ATIVO) {
      throw new ConflictException("Motorista não está ativo");
    }

    const entrega = await this.entregaModel.create({
      pedidoId,
      fornecedorId,
      motoristaId: motorista._id.toString(),
      caminhaoId: caminhao._id.toString(),
      enderecoId: pedido.enderecoId,
      status: EntregaStatus.AGUARDANDO,
    });

    await this.caminhoesService.marcarEmEntrega(caminhao._id.toString());
    await this.pedidosService.marcarEmEntrega(pedidoId);

    await this.notificacoesService.notify({
      usuarioId: motorista.userId,
      tipo: NotificacaoTipo.ENTREGA_ATRIBUIDA,
      titulo: "Nova entrega atribuída",
      mensagem: "Você tem uma nova entrega para realizar. Verifique os detalhes no app.",
      metadata: { entregaId: entrega._id.toString(), pedidoId },
    });

    this.realtimeGateway.emitToRoom(roomPedido(pedidoId), SocketEvent.ENTREGA_CRIADA, {
      entregaId: entrega._id.toString(),
    });

    return entrega;
  }

  async findById(id: string): Promise<EntregaDocument> {
    const entrega = await this.entregaModel.findById(id);
    if (!entrega) {
      throw new NotFoundException("Entrega não encontrada");
    }
    return entrega;
  }

  async findByPedido(pedidoId: string): Promise<EntregaDocument | null> {
    return this.entregaModel.findOne({ pedidoId });
  }

  async findEndereco(entregaId: string) {
    const entrega = await this.findById(entregaId);
    return this.enderecosService.findById(entrega.enderecoId);
  }

  listByMotorista(motoristaId: string): Promise<EntregaDocument[]> {
    return this.entregaModel.find({ motoristaId }).sort({ createdAt: -1 });
  }

  listByFornecedor(fornecedorId: string): Promise<EntregaDocument[]> {
    return this.entregaModel.find({ fornecedorId }).sort({ createdAt: -1 });
  }

  list(): Promise<EntregaDocument[]> {
    return this.entregaModel.find().sort({ createdAt: -1 });
  }

  async assertPertenceAoMotorista(entregaId: string, motoristaId: string): Promise<EntregaDocument> {
    const entrega = await this.findById(entregaId);
    if (entrega.motoristaId !== motoristaId) {
      throw new ForbiddenException("Entrega não pertence a este motorista");
    }
    return entrega;
  }

  /**
   * Autorização de LEITURA de uma entrega: nunca confia apenas no ID vindo
   * da URL — verifica que o usuário autenticado realmente tem relação com
   * a entrega (cliente dono do pedido, motorista designado, fornecedor da
   * própria empresa). ADMIN sempre pode. Mesma exigência já aplicada às
   * salas de Socket.IO em RealtimeGateway.
   */
  async assertLeituraAutorizada(entrega: EntregaDocument, actor: JwtPayload): Promise<void> {
    if (actor.role === Role.ADMIN) return;

    if (actor.role === Role.FORNECEDOR) {
      if (actor.fornecedorId === entrega.fornecedorId) return;
      throw new ForbiddenException("Entrega não pertence à sua empresa");
    }

    if (actor.role === Role.MOTORISTA) {
      const motorista = await this.motoristasService.findByUserId(actor.sub);
      if (motorista._id.toString() === entrega.motoristaId) return;
      throw new ForbiddenException("Entrega não pertence a este motorista");
    }

    if (actor.role === Role.CLIENTE) {
      const [pedido, cliente] = await Promise.all([
        this.pedidosService.findById(entrega.pedidoId),
        this.clientesService.findByUserId(actor.sub),
      ]);
      if (cliente._id.toString() === pedido.clienteId) return;
      throw new ForbiddenException("Entrega não pertence a este cliente");
    }

    throw new ForbiddenException("Sem permissão para acessar esta entrega");
  }

  /**
   * Único ponto de transição de status. Aplica a state machine de domínio
   * e usa findOneAndUpdate com precondição de status atual para evitar
   * race condition entre transições concorrentes da mesma entrega.
   */
  async transicionar(
    entregaId: string,
    motoristaId: string,
    dto: TransicaoEntregaDto,
  ): Promise<EntregaDocument> {
    const atual = await this.assertPertenceAoMotorista(entregaId, motoristaId);

    if (!this.stateMachine.ehValida(atual.status, dto.status)) {
      throw new ConflictException(`Transição inválida: ${atual.status} -> ${dto.status}`);
    }

    if (dto.status === EntregaStatus.FINALIZADO) {
      const assinaturaExiste = (await this.assinaturaModel.countDocuments({ entregaId })) > 0;
      if (!assinaturaExiste) {
        throw new ConflictException("É necessário coletar a assinatura do cliente antes de finalizar a entrega");
      }
    }

    const update: Record<string, unknown> = { status: dto.status };

    if (dto.status === EntregaStatus.CHEGUEI) {
      if (dto.latitude === undefined || dto.longitude === undefined) {
        throw new ConflictException("Latitude e longitude são obrigatórias para registrar chegada");
      }
      update.chegadaLatitude = dto.latitude;
      update.chegadaLongitude = dto.longitude;
      update.chegadaEm = new Date();
    }

    if (dto.status === EntregaStatus.FINALIZADO) {
      update.finalizadaEm = new Date();
    }

    const entrega = await this.entregaModel.findOneAndUpdate(
      { _id: entregaId, status: atual.status },
      update,
      { new: true },
    );
    if (!entrega) {
      throw new ConflictException("A entrega já foi alterada por outra operação. Recarregue e tente novamente.");
    }

    await this.aplicarEfeitosColaterais(entrega, dto);

    return entrega;
  }

  private async aplicarEfeitosColaterais(entrega: EntregaDocument, dto: TransicaoEntregaDto): Promise<void> {
    const pedido = await this.pedidosService.findById(entrega.pedidoId);
    const cliente = await this.clientesService.findById(pedido.clienteId);

    this.realtimeGateway.emitToRoom(roomEntrega(entrega._id.toString()), SocketEvent.ENTREGA_STATUS, {
      entregaId: entrega._id.toString(),
      status: entrega.status,
      chegadaLatitude: entrega.chegadaLatitude,
      chegadaLongitude: entrega.chegadaLongitude,
    });
    this.realtimeGateway.emitToRoom(roomPedido(entrega.pedidoId), SocketEvent.ENTREGA_STATUS, {
      entregaId: entrega._id.toString(),
      status: entrega.status,
    });

    if (cliente) {
      await this.notificacoesService.notify({
        usuarioId: cliente.userId,
        tipo: NotificacaoTipo.ENTREGA_STATUS,
        titulo: "Atualização da sua entrega",
        mensagem: `Status atualizado para ${entrega.status}`,
        metadata: { entregaId: entrega._id.toString(), status: entrega.status },
      });
    }

    if (entrega.status === EntregaStatus.CHEGUEI && dto.latitude !== undefined && dto.longitude !== undefined) {
      const endereco = await this.enderecosService.findById(entrega.enderecoId);
      if (endereco.latitude !== null && endereco.longitude !== null) {
        const distancia = distanciaMetros(dto.latitude, dto.longitude, endereco.latitude, endereco.longitude);
        if (distancia > CHEGADA_RAIO_METROS_ALERTA) {
          this.logger.warn(
            `Check-in de chegada da entrega ${entrega._id.toString()} está a ${Math.round(distancia)}m do endereço de destino`,
          );
        }
      }
    }

    if (entrega.status === EntregaStatus.EM_DESLOCAMENTO) {
      // O tracking WaterGo é independente do Waze/Google Maps (usados
      // apenas para navegação): inicia automaticamente quando a viagem
      // operacional começa, nunca rastreando o motorista fora disso.
      await this.trackingService.iniciar(entrega);
    }

    if (entrega.status === EntregaStatus.RECUSADO || entrega.status === EntregaStatus.CANCELADO) {
      await this.caminhoesService.liberar(entrega.caminhaoId);
      await this.trackingService.parar(entrega);
    }

    if (entrega.status === EntregaStatus.FINALIZADO) {
      await this.caminhoesService.liberar(entrega.caminhaoId);
      await this.pedidosService.marcarConcluido(entrega.pedidoId);
      await this.trackingService.parar(entrega);

      this.realtimeGateway.emitToRoom(roomPedido(entrega.pedidoId), SocketEvent.ENTREGA_FINALIZADA, {
        entregaId: entrega._id.toString(),
      });

      if (cliente) {
        await this.notificacoesService.notify({
          usuarioId: cliente.userId,
          tipo: NotificacaoTipo.ENTREGA_FINALIZADA,
          titulo: "Entrega finalizada",
          mensagem: "Sua entrega foi concluída. O comprovante já está disponível.",
          metadata: { entregaId: entrega._id.toString() },
        });
      }
    }
  }

  calcularDistanciaAtePonto(lat1: number, lon1: number, lat2: number, lon2: number): number {
    return distanciaMetros(lat1, lon1, lat2, lon2);
  }

  get raioAlertaMetros(): number {
    return CHEGADA_RAIO_METROS_ALERTA;
  }
}

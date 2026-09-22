import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Queue } from "bullmq";
import { Model } from "mongoose";
import { NotificacaoTipo, SocketEvent, roomUsuario } from "@watergo/contracts";
import { Notificacao, NotificacaoDocument } from "./schemas/notificacao.schema";
import { RealtimeGateway } from "../../realtime/realtime.gateway";
import { MessagingService } from "../../messaging/messaging.service";
import { PushDispatchJobData } from "./notificacoes.processor";

export interface NotifyInput {
  usuarioId: string;
  tipo: NotificacaoTipo;
  titulo: string;
  mensagem: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class NotificacoesService {
  private readonly logger = new Logger("NotificacoesService");

  constructor(
    @InjectModel(Notificacao.name) private readonly notificacaoModel: Model<NotificacaoDocument>,
    private readonly realtimeGateway: RealtimeGateway,
    private readonly messagingService: MessagingService,
    @InjectQueue("notifications") private readonly notificationsQueue: Queue<PushDispatchJobData>,
  ) {}

  async notify(input: NotifyInput): Promise<NotificacaoDocument> {
    const notificacao = await this.notificacaoModel.create({
      usuarioId: input.usuarioId,
      tipo: input.tipo,
      titulo: input.titulo,
      mensagem: input.mensagem,
      metadata: input.metadata ?? {},
      lida: false,
    });

    this.realtimeGateway.emitToRoom(roomUsuario(input.usuarioId), SocketEvent.NOTIFICACAO_NOVA, {
      id: notificacao._id.toString(),
      tipo: notificacao.tipo,
      titulo: notificacao.titulo,
      mensagem: notificacao.mensagem,
    });

    this.messagingService.publish(`notificacao.${input.tipo.toLowerCase()}`, {
      usuarioId: input.usuarioId,
      tipo: input.tipo,
      titulo: input.titulo,
      mensagem: input.mensagem,
    });

    this.notificationsQueue
      .add("push-dispatch", { usuarioId: input.usuarioId, titulo: input.titulo, mensagem: input.mensagem })
      .catch((err: Error) => this.logger.warn(`Falha ao enfileirar push: ${err.message}`));

    return notificacao;
  }

  listByUsuario(usuarioId: string): Promise<NotificacaoDocument[]> {
    return this.notificacaoModel.find({ usuarioId }).sort({ createdAt: -1 }).limit(100);
  }

  async marcarLida(id: string, usuarioId: string): Promise<NotificacaoDocument> {
    const notificacao = await this.notificacaoModel.findOneAndUpdate(
      { _id: id, usuarioId },
      { lida: true },
      { new: true },
    );
    if (!notificacao) {
      throw new NotFoundException("Notificação não encontrada");
    }
    return notificacao;
  }

  countNaoLidas(usuarioId: string): Promise<number> {
    return this.notificacaoModel.countDocuments({ usuarioId, lida: false });
  }
}

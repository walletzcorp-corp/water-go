import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Inject, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { UsersService } from "../users/users.service";
import { PUSH_ADAPTER, PushAdapter } from "./push/push-adapter";

export interface PushDispatchJobData {
  usuarioId: string;
  titulo: string;
  mensagem: string;
}

@Processor("notifications")
export class NotificacoesProcessor extends WorkerHost {
  private readonly logger = new Logger("NotificacoesProcessor");

  constructor(
    private readonly usersService: UsersService,
    @Inject(PUSH_ADAPTER) private readonly pushAdapter: PushAdapter,
  ) {
    super();
  }

  async process(job: Job<PushDispatchJobData>): Promise<void> {
    if (job.name !== "push-dispatch") return;

    if (!this.pushAdapter.isConfigured()) {
      this.logger.debug(`Push não configurado — notificação ${job.data.usuarioId} permanece apenas interna`);
      return;
    }

    const user = await this.usersService.findByIdOrNull(job.data.usuarioId);
    const result = await this.pushAdapter.send(
      job.data.usuarioId,
      job.data.titulo,
      job.data.mensagem,
      user?.deviceToken ?? undefined,
    );

    if (!result.sent) {
      this.logger.debug(`Push não enviado para ${job.data.usuarioId}: ${result.reason}`);
    }
  }
}

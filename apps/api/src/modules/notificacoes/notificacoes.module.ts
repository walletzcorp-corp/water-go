import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Notificacao, NotificacaoSchema } from "./schemas/notificacao.schema";
import { NotificacoesService } from "./notificacoes.service";
import { NotificacoesController } from "./notificacoes.controller";
import { NotificacoesProcessor } from "./notificacoes.processor";
import { PUSH_ADAPTER } from "./push/push-adapter";
import { FirebasePushAdapter } from "./push/firebase-push.adapter";
import { RealtimeModule } from "../../realtime/realtime.module";
import { MessagingModule } from "../../messaging/messaging.module";
import { UsersModule } from "../users/users.module";

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Notificacao.name, schema: NotificacaoSchema }]),
    BullModule.registerQueue({ name: "notifications" }),
    RealtimeModule,
    MessagingModule,
    UsersModule,
  ],
  controllers: [NotificacoesController],
  providers: [
    NotificacoesService,
    NotificacoesProcessor,
    { provide: PUSH_ADAPTER, useClass: FirebasePushAdapter },
  ],
  exports: [NotificacoesService],
})
export class NotificacoesModule {}

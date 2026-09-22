import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { App, cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { AppConfig } from "../../../config/configuration";
import { PushAdapter, PushSendResult } from "./push-adapter";

/**
 * Adapter para push mobile via Firebase Cloud Messaging.
 * Sem credenciais configuradas, o app continua funcionando normalmente
 * com notificações apenas internas (sem push) — nunca falha a operação
 * principal por falta de configuração externa.
 *
 * O envio real depende de cada usuário possuir um deviceToken registrado
 * (armazenado pelo app mobile via endpoint próprio); sem token registrado
 * o envio é reportado como não realizado, nunca como sucesso simulado.
 */
@Injectable()
export class FirebasePushAdapter implements PushAdapter {
  private readonly logger = new Logger("FirebasePushAdapter");
  private app: App | null = null;

  constructor(private readonly configService: ConfigService<AppConfig, true>) {}

  isConfigured(): boolean {
    const firebase = this.configService.get("firebase", { infer: true });
    return Boolean(firebase.projectId && firebase.clientEmail && firebase.privateKey);
  }

  private getApp(): App {
    if (this.app) return this.app;
    const firebase = this.configService.get("firebase", { infer: true });
    const existing = getApps()[0];
    this.app =
      existing ??
      initializeApp({
        credential: cert({
          projectId: firebase.projectId,
          clientEmail: firebase.clientEmail,
          privateKey: firebase.privateKey?.replace(/\\n/g, "\n"),
        }),
      });
    return this.app;
  }

  async send(usuarioId: string, titulo: string, mensagem: string, deviceToken?: string): Promise<PushSendResult> {
    if (!this.isConfigured()) {
      return { sent: false, reason: "FIREBASE_NOT_CONFIGURED" };
    }
    if (!deviceToken) {
      return { sent: false, reason: "DEVICE_TOKEN_NOT_REGISTERED" };
    }
    try {
      const messaging = getMessaging(this.getApp());
      await messaging.send({
        token: deviceToken,
        notification: { title: titulo, body: mensagem },
      });
      return { sent: true };
    } catch (err) {
      this.logger.warn(`Falha ao enviar push para usuário ${usuarioId}: ${(err as Error).message}`);
      return { sent: false, reason: "SEND_FAILED" };
    }
  }
}

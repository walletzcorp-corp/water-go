import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as amqp from "amqp-connection-manager";
import type { ConfirmChannel } from "amqplib";
import { AppConfig } from "../config/configuration";

export const WATERGO_EXCHANGE = "watergo.events";
export const NOTIFICATIONS_QUEUE = "watergo.notifications";

@Injectable()
export class MessagingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger("MessagingService");
  private connection!: amqp.AmqpConnectionManager;
  private channelWrapper!: amqp.ChannelWrapper;

  constructor(private readonly configService: ConfigService<AppConfig, true>) {}

  onModuleInit(): void {
    const url = this.configService.get("rabbitmqUrl", { infer: true });
    this.connection = amqp.connect([url]);
    this.connection.on("disconnect", (params) => {
      this.logger.warn(`RabbitMQ desconectado: ${params.err?.message ?? "motivo desconhecido"}`);
    });

    this.channelWrapper = this.connection.createChannel({
      json: true,
      setup: async (channel: ConfirmChannel) => {
        await channel.assertExchange(WATERGO_EXCHANGE, "topic", { durable: true });
        await channel.assertQueue(NOTIFICATIONS_QUEUE, { durable: true });
        await channel.bindQueue(NOTIFICATIONS_QUEUE, WATERGO_EXCHANGE, "#");
      },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.channelWrapper?.close();
    await this.connection?.close();
  }

  publish(routingKey: string, payload: Record<string, unknown>): void {
    this.channelWrapper
      .publish(WATERGO_EXCHANGE, routingKey, payload)
      .catch((err: Error) => this.logger.warn(`Falha ao publicar evento ${routingKey}: ${err.message}`));
  }

  async consume(handler: (routingKey: string, payload: unknown) => Promise<void>): Promise<void> {
    await this.channelWrapper.addSetup(async (channel: ConfirmChannel) => {
      await channel.consume(NOTIFICATIONS_QUEUE, async (msg) => {
        if (!msg) return;
        try {
          const payload = JSON.parse(msg.content.toString());
          await handler(msg.fields.routingKey, payload);
          channel.ack(msg);
        } catch (err) {
          this.logger.error(`Erro ao processar mensagem: ${(err as Error).message}`);
          channel.nack(msg, false, false);
        }
      });
    });
  }
}

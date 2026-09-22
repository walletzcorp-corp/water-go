import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { MercadoPagoConfig, Payment } from "mercadopago";
import { PagamentoMetodo } from "@watergo/contracts";
import { AppConfig } from "../../config/configuration";
import { PaymentChargeResult, PaymentProvider } from "./payment-provider";

/**
 * Adapter de pagamento via Mercado Pago. Sem MERCADOPAGO_ACCESS_TOKEN
 * configurado, todo pagamento é reportado como indisponível — nunca
 * simulamos aprovação. Ao integrar outro gateway (PagSeguro, PIX direto),
 * basta implementar PaymentProvider e trocar o provider no módulo.
 */
@Injectable()
export class MercadoPagoProvider implements PaymentProvider {
  private readonly logger = new Logger("MercadoPagoProvider");

  constructor(private readonly configService: ConfigService<AppConfig, true>) {}

  isConfigured(): boolean {
    return Boolean(this.configService.get("mercadoPagoAccessToken", { infer: true }));
  }

  async charge(pedidoId: string, valor: number, metodo: PagamentoMetodo): Promise<PaymentChargeResult> {
    if (!this.isConfigured()) {
      return { aprovado: false, disponivel: false, motivo: "MERCADOPAGO_NOT_CONFIGURED" };
    }

    try {
      const accessToken = this.configService.get("mercadoPagoAccessToken", { infer: true }) as string;
      const client = new MercadoPagoConfig({ accessToken });
      const paymentClient = new Payment(client);

      if (metodo !== PagamentoMetodo.PIX) {
        return { aprovado: false, disponivel: false, motivo: "METODO_REQUER_INTEGRACAO_CHECKOUT_TRANSPARENTE" };
      }

      const result = await paymentClient.create({
        body: {
          transaction_amount: valor,
          description: `Pedido WaterGo ${pedidoId}`,
          payment_method_id: "pix",
          payer: { email: "cliente@watergo.app" },
        },
      });

      return {
        aprovado: result.status === "approved",
        disponivel: true,
        referenciaExterna: result.id?.toString(),
      };
    } catch (err) {
      this.logger.error(`Falha ao criar cobrança Mercado Pago: ${(err as Error).message}`);
      return { aprovado: false, disponivel: false, motivo: "GATEWAY_ERROR" };
    }
  }
}

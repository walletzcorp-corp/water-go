import { PagamentoMetodo } from "@watergo/contracts";

export const PAYMENT_PROVIDER = "PAYMENT_PROVIDER";

export interface PaymentChargeResult {
  aprovado: boolean;
  disponivel: boolean;
  referenciaExterna?: string;
  motivo?: string;
}

export interface PaymentProvider {
  isConfigured(): boolean;
  charge(pedidoId: string, valor: number, metodo: PagamentoMetodo): Promise<PaymentChargeResult>;
}

export const PUSH_ADAPTER = "PUSH_ADAPTER";

export interface PushSendResult {
  sent: boolean;
  reason?: string;
}

export interface PushAdapter {
  isConfigured(): boolean;
  send(usuarioId: string, titulo: string, mensagem: string, deviceToken?: string): Promise<PushSendResult>;
}

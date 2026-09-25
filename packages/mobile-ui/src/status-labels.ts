export type StatusTone = "neutral" | "primary" | "success" | "danger" | "warning";

export const ENTREGA_STATUS_LABELS: Record<string, string> = {
  AGUARDANDO: "Aguardando",
  ACEITO: "Aceito",
  RECUSADO: "Recusado",
  EM_DESLOCAMENTO: "Em deslocamento",
  CHEGUEI: "Cheguei ao destino",
  DESCARREGANDO: "Descarregando",
  ENTREGUE: "Entregue",
  FINALIZADO: "Finalizado",
  CANCELADO: "Cancelado",
};

export const ENTREGA_STATUS_TONES: Record<string, StatusTone> = {
  AGUARDANDO: "neutral",
  ACEITO: "primary",
  RECUSADO: "danger",
  EM_DESLOCAMENTO: "warning",
  CHEGUEI: "warning",
  DESCARREGANDO: "warning",
  ENTREGUE: "success",
  FINALIZADO: "success",
  CANCELADO: "danger",
};

export const PEDIDO_STATUS_LABELS: Record<string, string> = {
  ABERTO: "Aguardando cotação",
  COTACAO_SELECIONADA: "Cotação selecionada",
  CONFIRMADO: "Fornecedor escolhido",
  EM_ENTREGA: "Em trânsito",
  CONCLUIDO: "Entregue",
  CANCELADO: "Cancelado",
};

export const PEDIDO_STATUS_TONES: Record<string, StatusTone> = {
  ABERTO: "neutral",
  COTACAO_SELECIONADA: "primary",
  CONFIRMADO: "primary",
  EM_ENTREGA: "warning",
  CONCLUIDO: "success",
  CANCELADO: "danger",
};

import { EntregaStatus } from "./enums";

/**
 * Fonte única de verdade das transições válidas do status de entrega.
 * O backend é a autoridade que aplica esta máquina; o frontend/app apenas
 * a consulta para habilitar/desabilitar ações na UI.
 */
export const ENTREGA_TRANSITIONS: Record<EntregaStatus, EntregaStatus[]> = {
  [EntregaStatus.AGUARDANDO]: [EntregaStatus.ACEITO, EntregaStatus.RECUSADO, EntregaStatus.CANCELADO],
  [EntregaStatus.ACEITO]: [EntregaStatus.EM_DESLOCAMENTO, EntregaStatus.CANCELADO],
  [EntregaStatus.RECUSADO]: [],
  [EntregaStatus.EM_DESLOCAMENTO]: [EntregaStatus.CHEGUEI, EntregaStatus.CANCELADO],
  [EntregaStatus.CHEGUEI]: [EntregaStatus.DESCARREGANDO, EntregaStatus.CANCELADO],
  [EntregaStatus.DESCARREGANDO]: [EntregaStatus.ENTREGUE, EntregaStatus.CANCELADO],
  [EntregaStatus.ENTREGUE]: [EntregaStatus.FINALIZADO],
  [EntregaStatus.FINALIZADO]: [],
  [EntregaStatus.CANCELADO]: [],
};

export function isValidEntregaTransition(from: EntregaStatus, to: EntregaStatus): boolean {
  return ENTREGA_TRANSITIONS[from]?.includes(to) ?? false;
}

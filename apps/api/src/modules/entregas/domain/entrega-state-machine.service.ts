import { Injectable } from "@nestjs/common";
import { EntregaStatus, isValidEntregaTransition } from "@watergo/contracts";

/**
 * Serviço de domínio responsável por decidir se uma transição de status
 * de entrega é válida. É a única autoridade sobre transições — nenhum
 * controller ou app cliente pode alterar o status sem passar por aqui.
 */
@Injectable()
export class EntregaStateMachineService {
  assertTransicaoValida(atual: EntregaStatus, proximo: EntregaStatus): void {
    if (!isValidEntregaTransition(atual, proximo)) {
      throw new Error(`Transição inválida: ${atual} -> ${proximo}`);
    }
  }

  ehValida(atual: EntregaStatus, proximo: EntregaStatus): boolean {
    return isValidEntregaTransition(atual, proximo);
  }
}

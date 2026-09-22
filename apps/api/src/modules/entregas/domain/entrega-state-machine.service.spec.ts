import { EntregaStatus } from "@watergo/contracts";
import { EntregaStateMachineService } from "./entrega-state-machine.service";

describe("EntregaStateMachineService", () => {
  const service = new EntregaStateMachineService();

  it("permite transição válida AGUARDANDO -> ACEITO", () => {
    expect(service.ehValida(EntregaStatus.AGUARDANDO, EntregaStatus.ACEITO)).toBe(true);
  });

  it("permite o fluxo completo da entrega em sequência", () => {
    const fluxo = [
      EntregaStatus.AGUARDANDO,
      EntregaStatus.ACEITO,
      EntregaStatus.EM_DESLOCAMENTO,
      EntregaStatus.CHEGUEI,
      EntregaStatus.DESCARREGANDO,
      EntregaStatus.ENTREGUE,
      EntregaStatus.FINALIZADO,
    ];
    for (let i = 0; i < fluxo.length - 1; i++) {
      expect(service.ehValida(fluxo[i], fluxo[i + 1])).toBe(true);
    }
  });

  it("rejeita transição inválida FINALIZADO -> EM_DESLOCAMENTO", () => {
    expect(service.ehValida(EntregaStatus.FINALIZADO, EntregaStatus.EM_DESLOCAMENTO)).toBe(false);
  });

  it("rejeita pular etapas: AGUARDANDO -> ENTREGUE", () => {
    expect(service.ehValida(EntregaStatus.AGUARDANDO, EntregaStatus.ENTREGUE)).toBe(false);
  });

  it("rejeita qualquer transição a partir de estados finais", () => {
    expect(service.ehValida(EntregaStatus.FINALIZADO, EntregaStatus.ACEITO)).toBe(false);
    expect(service.ehValida(EntregaStatus.CANCELADO, EntregaStatus.ACEITO)).toBe(false);
    expect(service.ehValida(EntregaStatus.RECUSADO, EntregaStatus.ACEITO)).toBe(false);
  });

  it("assertTransicaoValida lança erro em transição inválida", () => {
    expect(() => service.assertTransicaoValida(EntregaStatus.FINALIZADO, EntregaStatus.ACEITO)).toThrow();
  });

  it("assertTransicaoValida não lança em transição válida", () => {
    expect(() => service.assertTransicaoValida(EntregaStatus.AGUARDANDO, EntregaStatus.CANCELADO)).not.toThrow();
  });
});

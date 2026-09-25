/**
 * Formata uma data "somente dia" (ex: data de entrega desejada) sem
 * conversão de fuso horário. `new Date("2026-10-01").toLocaleDateString()`
 * pode exibir o dia anterior em fusos negativos (ex: Brasil), pois a
 * string ISO sem horário é interpretada como meia-noite UTC.
 */
export function formatDateOnly(value: string | Date): string {
  return new Date(value).toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

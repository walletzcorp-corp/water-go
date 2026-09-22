const STYLES: Record<string, string> = {
  ABERTO: "badge-primary",
  COTACAO_SELECIONADA: "badge-warning",
  CONFIRMADO: "badge-primary",
  EM_ENTREGA: "badge-warning",
  CONCLUIDO: "badge-success",
  CANCELADO: "badge-danger",

  ENVIADA: "badge-primary",
  ATUALIZADA: "badge-primary",
  RETIRADA: "badge-neutral",
  SELECIONADA: "badge-success",
  RECUSADA: "badge-danger",

  DISPONIVEL: "badge-success",
  EM_MANUTENCAO: "badge-warning",
  MANUTENCAO: "badge-warning",
  INATIVO: "badge-neutral",

  AGUARDANDO: "badge-neutral",
  ACEITO: "badge-primary",
  EM_DESLOCAMENTO: "badge-warning",
  CHEGUEI: "badge-warning",
  DESCARREGANDO: "badge-warning",
  ENTREGUE: "badge-success",
  FINALIZADO: "badge-success",

  ATIVA: "badge-success",
  ATIVO: "badge-success",
  INATIVA: "badge-neutral",

  PENDENTE: "badge-neutral",
  PROCESSANDO: "badge-warning",
  APROVADO: "badge-success",
  INDISPONIVEL: "badge-neutral",
};

export function StatusBadge({ status }: { status: string }) {
  const cls = STYLES[status] ?? "badge-neutral";
  return <span className={`badge ${cls}`}>{status.replace(/_/g, " ")}</span>;
}

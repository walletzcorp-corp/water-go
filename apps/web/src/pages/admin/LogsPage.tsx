import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { useAuditLog } from "@/lib/api-hooks";

export default function LogsPage() {
  const { data: logs, isLoading } = useAuditLog();

  return (
    <div>
      <PageHeader title="Logs de auditoria" subtitle="Últimos eventos críticos registrados" />
      <div className="card">
        {isLoading && <LoadingState />}
        {!isLoading && (!logs || logs.length === 0) && <EmptyState title="Nenhum evento registrado ainda" />}
        {!isLoading && logs && logs.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Ação</th>
                <th>Entidade</th>
                <th>Usuário</th>
                <th>Data/Hora</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l: any) => (
                <tr key={l.id}>
                  <td>{l.acao}</td>
                  <td>
                    {l.entidade} ({l.entidadeId.slice(-6)})
                  </td>
                  <td>{l.usuarioId.slice(-6)}</td>
                  <td>{new Date(l.dataHora).toLocaleString("pt-BR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

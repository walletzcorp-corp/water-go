import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { StatusBadge } from "@/components/StatusBadge";
import { useMotoristas } from "@/lib/api-hooks";

export default function MotoristasAdminPage() {
  const { data: motoristas, isLoading } = useMotoristas();

  return (
    <div>
      <PageHeader title="Motoristas" subtitle="Todos os motoristas cadastrados na plataforma" />
      <div className="card">
        {isLoading && <LoadingState />}
        {!isLoading && (!motoristas || motoristas.length === 0) && <EmptyState title="Nenhum motorista cadastrado" />}
        {!isLoading && motoristas && motoristas.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Telefone</th>
                <th>CNH</th>
                <th>Empresa</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {motoristas.map((m: any) => (
                <tr key={m.id}>
                  <td>{m.telefone}</td>
                  <td>{m.cnh}</td>
                  <td>{m.empresaId}</td>
                  <td>
                    <StatusBadge status={m.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

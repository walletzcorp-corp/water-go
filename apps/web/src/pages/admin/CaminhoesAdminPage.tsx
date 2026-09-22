import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { StatusBadge } from "@/components/StatusBadge";
import { useCaminhoes } from "@/lib/api-hooks";

export default function CaminhoesAdminPage() {
  const { data: caminhoes, isLoading } = useCaminhoes();

  return (
    <div>
      <PageHeader title="Caminhões" subtitle="Toda a frota cadastrada na plataforma" />
      <div className="card">
        {isLoading && <LoadingState />}
        {!isLoading && (!caminhoes || caminhoes.length === 0) && <EmptyState title="Nenhum caminhão cadastrado" />}
        {!isLoading && caminhoes && caminhoes.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Placa</th>
                <th>Modelo</th>
                <th>Capacidade</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {caminhoes.map((c: any) => (
                <tr key={c.id}>
                  <td>{c.placa}</td>
                  <td>{c.modelo}</td>
                  <td>{c.capacidadeLitros}L</td>
                  <td>
                    <StatusBadge status={c.status} />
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

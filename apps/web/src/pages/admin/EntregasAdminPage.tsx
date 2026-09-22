import { Fragment, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { StatusBadge } from "@/components/StatusBadge";
import { LiveTrackingMap } from "@/components/LiveTrackingMap";
import { useEntregasAdmin } from "@/lib/api-hooks";

export default function EntregasAdminPage() {
  const { data: entregas, isLoading } = useEntregasAdmin();
  const [expandida, setExpandida] = useState<string | null>(null);

  return (
    <div>
      <PageHeader title="Entregas" subtitle="Todas as entregas da plataforma" />
      <div className="card">
        {isLoading && <LoadingState />}
        {!isLoading && (!entregas || entregas.length === 0) && <EmptyState title="Nenhuma entrega registrada" />}
        {!isLoading && entregas && entregas.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Fornecedor</th>
                <th>Criada em</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {entregas.map((e: any) => (
                <Fragment key={e.id}>
                  <tr>
                    <td>
                      <StatusBadge status={e.status} />
                    </td>
                    <td>{e.fornecedorId}</td>
                    <td>{new Date(e.createdAt).toLocaleString("pt-BR")}</td>
                    <td>
                      {e.status === "EM_DESLOCAMENTO" && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setExpandida(expandida === e.id ? null : e.id)}
                        >
                          {expandida === e.id ? "Ocultar mapa" : "Ver no mapa"}
                        </button>
                      )}
                    </td>
                  </tr>
                  {expandida === e.id && (
                    <tr>
                      <td colSpan={4}>
                        <LiveTrackingMap entregaId={e.id} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

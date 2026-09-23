import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { StatusBadge } from "@/components/StatusBadge";
import { usePedidos } from "@/lib/api-hooks";
import { formatDateOnly } from "@/lib/format";

export default function PedidosAdminPage() {
  const { data: pedidos, isLoading } = usePedidos();

  return (
    <div>
      <PageHeader title="Pedidos" subtitle="Todos os pedidos da plataforma" />
      <div className="card">
        {isLoading && <LoadingState />}
        {!isLoading && (!pedidos || pedidos.length === 0) && <EmptyState title="Nenhum pedido registrado" />}
        {!isLoading && pedidos && pedidos.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Quantidade</th>
                <th>Status</th>
                <th>Valor</th>
                <th>Data de entrega</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((p: any) => (
                <tr key={p.id}>
                  <td>{p.tipoAgua}</td>
                  <td>{p.quantidadeLitros}L</td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td>{p.valor ? `R$ ${Number(p.valor).toFixed(2)}` : "-"}</td>
                  <td>{formatDateOnly(p.dataEntrega)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

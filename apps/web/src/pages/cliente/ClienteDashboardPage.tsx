import { Link } from "react-router-dom";
import { PageHeader, StatCard } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { StatusBadge } from "@/components/StatusBadge";
import { usePedidos } from "@/lib/api-hooks";
import { formatDateOnly } from "@/lib/format";

export default function ClienteDashboardPage() {
  const { data: pedidos, isLoading } = usePedidos();

  const abertos = pedidos?.filter((p: any) => p.status === "ABERTO").length ?? 0;
  const emAndamento =
    pedidos?.filter((p: any) => ["COTACAO_SELECIONADA", "CONFIRMADO", "EM_ENTREGA"].includes(p.status)).length ?? 0;
  const concluidos = pedidos?.filter((p: any) => p.status === "CONCLUIDO").length ?? 0;

  return (
    <div>
      <PageHeader
        title="Meu painel"
        subtitle="Acompanhe seus pedidos de água"
        action={
          <Link to="/cliente/novo-pedido" className="btn btn-primary">
            + Nova solicitação
          </Link>
        }
      />

      <div className="grid grid-cols-3 mt-4">
        <StatCard label="Pedidos aguardando cotação" value={abertos} />
        <StatCard label="Pedidos em andamento" value={emAndamento} />
        <StatCard label="Entregas concluídas" value={concluidos} />
      </div>

      <div className="card mt-4">
        <h3 style={{ marginTop: 0 }}>Pedidos recentes</h3>
        {isLoading && <LoadingState />}
        {!isLoading && (!pedidos || pedidos.length === 0) && (
          <EmptyState title="Nenhum pedido ainda" description="Crie sua primeira solicitação de água." />
        )}
        {!isLoading && pedidos && pedidos.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Quantidade</th>
                <th>Status</th>
                <th>Entrega prevista</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pedidos.slice(0, 5).map((p: any) => (
                <tr key={p.id}>
                  <td>{p.tipoAgua}</td>
                  <td>{p.quantidadeLitros}L</td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td>{formatDateOnly(p.dataEntrega)}</td>
                  <td>
                    <Link to={`/cliente/pedidos/${p.id}`}>Ver detalhes</Link>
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

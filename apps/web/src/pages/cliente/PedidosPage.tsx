import { Link } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { StatusBadge } from "@/components/StatusBadge";
import { usePedidos } from "@/lib/api-hooks";
import { formatDateOnly } from "@/lib/format";

const CONCLUIDOS = ["CONCLUIDO", "CANCELADO"];

export default function PedidosPage({ historico = false }: { historico?: boolean }) {
  const { data: pedidos, isLoading } = usePedidos();

  const filtrados = pedidos?.filter((p: any) => CONCLUIDOS.includes(p.status) === historico) ?? [];

  return (
    <div>
      <PageHeader title={historico ? "Histórico de pedidos" : "Meus pedidos"} />

      <div className="card">
        {isLoading && <LoadingState />}
        {!isLoading && filtrados.length === 0 && (
          <EmptyState title="Nenhum pedido encontrado" description={historico ? "Você ainda não concluiu nenhum pedido." : "Crie uma nova solicitação para começar."} />
        )}
        {!isLoading && filtrados.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Quantidade</th>
                <th>Status</th>
                <th>Valor</th>
                <th>Data de entrega</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((p: any) => (
                <tr key={p.id}>
                  <td>{p.tipoAgua}</td>
                  <td>{p.quantidadeLitros}L</td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td>{p.valor ? `R$ ${Number(p.valor).toFixed(2)}` : "-"}</td>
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

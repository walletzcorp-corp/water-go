import { Link } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { usePedidos } from "@/lib/api-hooks";

export default function AvaliacoesPage() {
  const { data: pedidos, isLoading } = usePedidos();
  const concluidos = pedidos?.filter((p: any) => p.status === "CONCLUIDO") ?? [];

  return (
    <div>
      <PageHeader title="Avaliações" subtitle="Avalie as entregas concluídas" />
      <div className="card">
        {isLoading && <LoadingState />}
        {!isLoading && concluidos.length === 0 && (
          <EmptyState title="Nenhuma entrega concluída ainda" description="Suas avaliações aparecerão aqui." />
        )}
        {!isLoading && concluidos.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Quantidade</th>
                <th>Valor</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {concluidos.map((p: any) => (
                <tr key={p.id}>
                  <td>{p.tipoAgua}</td>
                  <td>{p.quantidadeLitros}L</td>
                  <td>R$ {Number(p.valor ?? 0).toFixed(2)}</td>
                  <td>
                    <Link to={`/cliente/pedidos/${p.id}`}>Ver / avaliar</Link>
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

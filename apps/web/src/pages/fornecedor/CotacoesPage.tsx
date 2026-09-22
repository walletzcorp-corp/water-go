import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { StatusBadge } from "@/components/StatusBadge";
import { useMinhasCotacoes } from "@/lib/api-hooks";

export default function CotacoesPage() {
  const { data: cotacoes, isLoading } = useMinhasCotacoes();

  return (
    <div>
      <PageHeader title="Minhas cotações" subtitle="Cotações que você enviou" />
      <div className="card">
        {isLoading && <LoadingState />}
        {!isLoading && (!cotacoes || cotacoes.length === 0) && <EmptyState title="Nenhuma cotação enviada ainda" />}
        {!isLoading && cotacoes && cotacoes.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Preço</th>
                <th>Previsão</th>
                <th>Status</th>
                <th>Enviada em</th>
              </tr>
            </thead>
            <tbody>
              {cotacoes.map((c: any) => (
                <tr key={c.id}>
                  <td>R$ {Number(c.preco).toFixed(2)}</td>
                  <td>{new Date(c.previsaoEntrega).toLocaleString("pt-BR")}</td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td>{new Date(c.createdAt).toLocaleDateString("pt-BR")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

import { PageHeader, StatCard } from "@/components/PageHeader";
import { LoadingState } from "@/components/Feedback";
import { useFinanceiroFornecedor } from "@/lib/api-hooks";

export default function FinanceiroPage() {
  const { data, isLoading } = useFinanceiroFornecedor();
  if (isLoading || !data) return <LoadingState />;

  return (
    <div>
      <PageHeader title="Financeiro" subtitle="Faturamento estimado da sua empresa" />
      <div className="grid grid-cols-2">
        <StatCard label="Total de pedidos atendidos" value={data.totalPedidos} />
        <StatCard label="Faturamento estimado" value={`R$ ${Number(data.faturamentoEstimado).toFixed(2)}`} />
      </div>
    </div>
  );
}

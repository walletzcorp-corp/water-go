import { PageHeader, StatCard } from "@/components/PageHeader";
import { LoadingState } from "@/components/Feedback";
import { useDashboardFornecedor } from "@/lib/api-hooks";

export default function FornecedorDashboardPage() {
  const { data, isLoading } = useDashboardFornecedor();

  if (isLoading || !data) return <LoadingState />;

  return (
    <div>
      <PageHeader title="Painel do fornecedor" subtitle="Visão geral da sua operação" />
      <div className="grid grid-cols-4">
        <StatCard label="Total de entregas" value={data.totalEntregas} />
        <StatCard label="Em andamento" value={data.entregasEmAndamento} />
        <StatCard label="Finalizadas" value={data.entregasFinalizadas} />
        <StatCard label="Motoristas ativos" value={data.motoristasAtivos} />
      </div>
    </div>
  );
}

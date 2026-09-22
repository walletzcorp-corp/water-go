import { PageHeader, StatCard } from "@/components/PageHeader";
import { LoadingState } from "@/components/Feedback";
import { useDashboardAdmin } from "@/lib/api-hooks";

export default function AdminDashboardPage() {
  const { data, isLoading } = useDashboardAdmin();
  if (isLoading || !data) return <LoadingState />;

  return (
    <div>
      <PageHeader title="Painel administrativo" subtitle="Visão geral da plataforma WaterGo" />
      <div className="grid grid-cols-4">
        <StatCard label="Pedidos abertos" value={data.pedidosAbertos} />
        <StatCard label="Pedidos em andamento" value={data.pedidosEmAndamento} />
        <StatCard label="Entregas concluídas" value={data.entregasConcluidas} />
        <StatCard label="Fornecedores ativos" value={data.fornecedoresAtivos} />
        <StatCard label="Motoristas ativos" value={data.motoristasAtivos} />
      </div>
    </div>
  );
}

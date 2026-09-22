import { PageHeader, StatCard } from "@/components/PageHeader";
import { LoadingState } from "@/components/Feedback";
import { useFinanceiroAdmin } from "@/lib/api-hooks";

export default function FinanceiroAdminPage() {
  const { data, isLoading } = useFinanceiroAdmin();
  if (isLoading || !data) return <LoadingState />;

  return (
    <div>
      <PageHeader title="Financeiro" subtitle="Pagamentos aprovados na plataforma" />
      <div className="grid grid-cols-2">
        <StatCard label="Total aprovado" value={`R$ ${Number(data.totalAprovado).toFixed(2)}`} />
      </div>
    </div>
  );
}

import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { useAvaliacoesPorFornecedor, useFornecedores } from "@/lib/api-hooks";

function LinhaFornecedor({ fornecedor }: { fornecedor: any }) {
  const { data: avaliacoes, isLoading } = useAvaliacoesPorFornecedor(fornecedor.id);
  const media =
    avaliacoes && avaliacoes.length > 0
      ? (avaliacoes.reduce((sum: number, a: any) => sum + a.nota, 0) / avaliacoes.length).toFixed(2)
      : "-";

  return (
    <tr>
      <td>{fornecedor.razaoSocial}</td>
      <td>{isLoading ? "..." : avaliacoes?.length ?? 0}</td>
      <td>{isLoading ? "..." : media}</td>
    </tr>
  );
}

export default function AvaliacoesAdminPage() {
  const { data: fornecedores, isLoading } = useFornecedores();

  return (
    <div>
      <PageHeader title="Avaliações" subtitle="Nota média por fornecedor" />
      <div className="card">
        {isLoading && <LoadingState />}
        {!isLoading && (!fornecedores || fornecedores.length === 0) && <EmptyState title="Nenhum fornecedor cadastrado" />}
        {!isLoading && fornecedores && fornecedores.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Fornecedor</th>
                <th>Avaliações</th>
                <th>Nota média</th>
              </tr>
            </thead>
            <tbody>
              {fornecedores.map((f: any) => (
                <LinhaFornecedor key={f.id} fornecedor={f} />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

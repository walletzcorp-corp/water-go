import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { useClientes } from "@/lib/api-hooks";

export default function ClientesAdminPage() {
  const { data: clientes, isLoading } = useClientes();

  return (
    <div>
      <PageHeader title="Clientes" subtitle="Todos os clientes cadastrados" />
      <div className="card">
        {isLoading && <LoadingState />}
        {!isLoading && (!clientes || clientes.length === 0) && <EmptyState title="Nenhum cliente cadastrado" />}
        {!isLoading && clientes && clientes.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Telefone</th>
                <th>CPF/CNPJ</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((c: any) => (
                <tr key={c.id}>
                  <td>{c.telefone}</td>
                  <td>{c.cpfCnpj ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

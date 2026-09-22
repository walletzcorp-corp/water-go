import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { StatusBadge } from "@/components/StatusBadge";
import { useToggleUsuario, useUsuarios } from "@/lib/api-hooks";

export default function UsuariosPage() {
  const { data: usuarios, isLoading } = useUsuarios();
  const toggle = useToggleUsuario();

  return (
    <div>
      <PageHeader title="Usuários" subtitle="Todos os usuários cadastrados na plataforma" />
      <div className="card">
        {isLoading && <LoadingState />}
        {!isLoading && (!usuarios || usuarios.length === 0) && <EmptyState title="Nenhum usuário encontrado" />}
        {!isLoading && usuarios && usuarios.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Perfil</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u: any) => (
                <tr key={u.id}>
                  <td>{u.nome}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>
                    <StatusBadge status={u.status} />
                  </td>
                  <td>
                    <button
                      className="btn btn-secondary btn-sm"
                      disabled={toggle.isPending}
                      onClick={() => toggle.mutate({ id: u.id, ativar: u.status !== "ATIVA" })}
                    >
                      {u.status === "ATIVA" ? "Desativar" : "Ativar"}
                    </button>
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

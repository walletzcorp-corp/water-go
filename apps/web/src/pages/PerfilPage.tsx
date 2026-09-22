import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/PageHeader";

export default function PerfilPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div>
      <PageHeader title="Meu perfil" />
      <div className="card" style={{ maxWidth: 480 }}>
        <div className="form-group">
          <label className="form-label">Nome</label>
          <input className="form-input" value={user.nome} disabled />
        </div>
        <div className="form-group">
          <label className="form-label">E-mail</label>
          <input className="form-input" value={user.email} disabled />
        </div>
        <div className="form-group">
          <label className="form-label">Perfil</label>
          <input className="form-input" value={user.role} disabled />
        </div>
        <div className="form-group">
          <label className="form-label">Status da conta</label>
          <input className="form-input" value={user.status} disabled />
        </div>
      </div>
    </div>
  );
}

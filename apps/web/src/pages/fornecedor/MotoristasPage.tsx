import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { cadastroMotoristaSchema, CadastroMotoristaInput } from "@watergo/validation";
import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState, ErrorBanner, SuccessBanner } from "@/components/Feedback";
import { StatusBadge } from "@/components/StatusBadge";
import { apiErrorMessage } from "@/lib/api-client";
import { useCriarMotorista, useMotoristas } from "@/lib/api-hooks";

export default function MotoristasPage() {
  const { data: motoristas, isLoading } = useMotoristas();
  const criar = useCriarMotorista();
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; message: string } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CadastroMotoristaInput>({ resolver: zodResolver(cadastroMotoristaSchema) });

  async function onSubmit(data: CadastroMotoristaInput) {
    setFeedback(null);
    try {
      await criar.mutateAsync(data);
      setFeedback({ type: "success", message: "Motorista cadastrado com sucesso." });
      reset();
      setShowForm(false);
    } catch (err) {
      setFeedback({ type: "error", message: apiErrorMessage(err, "Não foi possível cadastrar o motorista") });
    }
  }

  return (
    <div>
      <PageHeader
        title="Motoristas"
        subtitle="Gerencie os motoristas da sua frota"
        action={
          <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
            {showForm ? "Cancelar" : "+ Cadastrar motorista"}
          </button>
        }
      />

      {feedback?.type === "error" && <ErrorBanner message={feedback.message} />}
      {feedback?.type === "success" && <SuccessBanner message={feedback.message} />}

      {showForm && (
        <div className="card">
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="grid grid-cols-2">
              <div className="form-group">
                <label className="form-label">Nome</label>
                <input className="form-input" {...register("nome")} />
                {errors.nome && <p className="form-error">{errors.nome.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label">E-mail</label>
                <input className="form-input" type="email" {...register("email")} />
                {errors.email && <p className="form-error">{errors.email.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label">Telefone</label>
                <input className="form-input" {...register("telefone")} />
                {errors.telefone && <p className="form-error">{errors.telefone.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label">CNH</label>
                <input className="form-input" {...register("cnh")} />
                {errors.cnh && <p className="form-error">{errors.cnh.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label">Senha de acesso ao app</label>
                <input className="form-input" type="password" {...register("senha")} />
                {errors.senha && <p className="form-error">{errors.senha.message}</p>}
              </div>
            </div>
            <button className="btn btn-primary" type="submit" disabled={criar.isPending}>
              {criar.isPending ? "Salvando..." : "Cadastrar"}
            </button>
          </form>
        </div>
      )}

      <div className="card mt-4">
        {isLoading && <LoadingState />}
        {!isLoading && (!motoristas || motoristas.length === 0) && <EmptyState title="Nenhum motorista cadastrado" />}
        {!isLoading && motoristas && motoristas.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Telefone</th>
                <th>CNH</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {motoristas.map((m: any) => (
                <tr key={m.id}>
                  <td>{m.telefone}</td>
                  <td>{m.cnh}</td>
                  <td>
                    <StatusBadge status={m.status} />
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

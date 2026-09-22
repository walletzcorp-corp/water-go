import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState, ErrorBanner, SuccessBanner } from "@/components/Feedback";
import { StatusBadge } from "@/components/StatusBadge";
import { apiErrorMessage } from "@/lib/api-client";
import { useCriarFornecedor, useFornecedores } from "@/lib/api-hooks";

const schema = z.object({
  razaoSocial: z.string().min(3, "Informe a razão social"),
  cnpj: z.string().min(11, "CNPJ inválido"),
  telefone: z.string().min(8, "Telefone inválido"),
  email: z.string().email("E-mail inválido"),
  senha: z.string().min(6, "Senha deve ter ao menos 6 caracteres"),
});
type FormInput = z.infer<typeof schema>;

export default function FornecedoresPage() {
  const { data: fornecedores, isLoading } = useFornecedores();
  const criar = useCriarFornecedor();
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; message: string } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormInput>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormInput) {
    setFeedback(null);
    try {
      await criar.mutateAsync(data);
      setFeedback({ type: "success", message: "Fornecedor cadastrado com sucesso." });
      reset();
      setShowForm(false);
    } catch (err) {
      setFeedback({ type: "error", message: apiErrorMessage(err, "Não foi possível cadastrar o fornecedor") });
    }
  }

  return (
    <div>
      <PageHeader
        title="Fornecedores"
        subtitle="Empresas distribuidoras de água cadastradas"
        action={
          <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
            {showForm ? "Cancelar" : "+ Cadastrar fornecedor"}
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
                <label className="form-label">Razão social</label>
                <input className="form-input" {...register("razaoSocial")} />
                {errors.razaoSocial && <p className="form-error">{errors.razaoSocial.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label">CNPJ</label>
                <input className="form-input" {...register("cnpj")} />
                {errors.cnpj && <p className="form-error">{errors.cnpj.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label">Telefone</label>
                <input className="form-input" {...register("telefone")} />
                {errors.telefone && <p className="form-error">{errors.telefone.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label">E-mail de acesso</label>
                <input className="form-input" type="email" {...register("email")} />
                {errors.email && <p className="form-error">{errors.email.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label">Senha</label>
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
        {!isLoading && (!fornecedores || fornecedores.length === 0) && <EmptyState title="Nenhum fornecedor cadastrado" />}
        {!isLoading && fornecedores && fornecedores.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Razão social</th>
                <th>CNPJ</th>
                <th>Telefone</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {fornecedores.map((f: any) => (
                <tr key={f.id}>
                  <td>{f.razaoSocial}</td>
                  <td>{f.cnpj}</td>
                  <td>{f.telefone}</td>
                  <td>
                    <StatusBadge status={f.ativo ? "ATIVO" : "INATIVO"} />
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

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";
import { apiErrorMessage } from "@/lib/api-client";
import { ErrorBanner } from "@/components/Feedback";

const registerSchema = z.object({
  nome: z.string().min(3, "Informe seu nome completo"),
  email: z.string().email("E-mail inválido"),
  telefone: z.string().min(8, "Telefone inválido"),
  senha: z.string().min(6, "Senha deve ter ao menos 6 caracteres"),
});
type RegisterInput = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(data: RegisterInput) {
    setServerError(null);
    setSubmitting(true);
    try {
      await registerUser(data);
      navigate("/cliente");
    } catch (err) {
      setServerError(apiErrorMessage(err, "Não foi possível criar sua conta"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="center-page">
      <div className="auth-card">
        <div className="auth-logo">WaterGo</div>
        <p className="text-muted mt-2" style={{ marginBottom: 24 }}>
          Crie sua conta de cliente
        </p>

        {serverError && <ErrorBanner message={serverError} />}

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="form-group">
            <label className="form-label">Nome completo</label>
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
            <label className="form-label">Senha</label>
            <input className="form-input" type="password" {...register("senha")} />
            {errors.senha && <p className="form-error">{errors.senha.message}</p>}
          </div>

          <button className="btn btn-primary" type="submit" disabled={submitting} style={{ width: "100%" }}>
            {submitting ? "Criando conta..." : "Criar conta"}
          </button>
        </form>

        <p className="text-sm text-muted mt-4">
          Já tem conta? <Link to="/login">Entrar</Link>
        </p>
      </div>
    </div>
  );
}

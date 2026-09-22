import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import { loginSchema, LoginInput } from "@watergo/validation";
import { Role } from "@watergo/contracts";
import { useAuth } from "@/lib/auth-context";
import { apiErrorMessage } from "@/lib/api-client";
import { ErrorBanner } from "@/components/Feedback";

function roleHome(role: Role): string {
  if (role === Role.ADMIN) return "/admin";
  if (role === Role.FORNECEDOR) return "/fornecedor";
  if (role === Role.MOTORISTA) return "/login?erro=app-mobile";
  return "/cliente";
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(data: LoginInput) {
    setServerError(null);
    setSubmitting(true);
    try {
      const user = await login(data.email, data.senha);
      if (user.role === Role.MOTORISTA) {
        setServerError("Motoristas devem usar o aplicativo móvel WaterGo Driver.");
        return;
      }
      navigate(roleHome(user.role));
    } catch (err) {
      setServerError(apiErrorMessage(err, "E-mail ou senha inválidos"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="center-page">
      <div className="auth-card">
        <div className="auth-logo">WaterGo</div>
        <p className="text-muted mt-2" style={{ marginBottom: 24 }}>
          Entre na sua conta para continuar
        </p>

        {serverError && <ErrorBanner message={serverError} />}

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="email">
              E-mail
            </label>
            <input id="email" className="form-input" type="email" {...register("email")} />
            {errors.email && <p className="form-error">{errors.email.message}</p>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="senha">
              Senha
            </label>
            <input id="senha" className="form-input" type="password" {...register("senha")} />
            {errors.senha && <p className="form-error">{errors.senha.message}</p>}
          </div>

          <button className="btn btn-primary" type="submit" disabled={submitting} style={{ width: "100%" }}>
            {submitting ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <p className="text-sm text-muted mt-4">
          Ainda não tem conta? <Link to="/registrar">Criar conta de cliente</Link>
        </p>
      </div>
    </div>
  );
}

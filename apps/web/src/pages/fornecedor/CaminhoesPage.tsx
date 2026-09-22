import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { cadastroCaminhaoSchema, CadastroCaminhaoInput } from "@watergo/validation";
import { TipoAgua } from "@watergo/contracts";
import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState, ErrorBanner, SuccessBanner } from "@/components/Feedback";
import { StatusBadge } from "@/components/StatusBadge";
import { apiErrorMessage } from "@/lib/api-client";
import { useCaminhoes, useCriarCaminhao } from "@/lib/api-hooks";

export default function CaminhoesPage() {
  const { data: caminhoes, isLoading } = useCaminhoes();
  const criar = useCriarCaminhao();
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; message: string } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CadastroCaminhaoInput>({
    resolver: zodResolver(cadastroCaminhaoSchema),
    defaultValues: { tiposAgua: [TipoAgua.POTAVEL] },
  });

  async function onSubmit(data: CadastroCaminhaoInput) {
    setFeedback(null);
    try {
      await criar.mutateAsync(data);
      setFeedback({ type: "success", message: "Caminhão cadastrado com sucesso." });
      reset();
      setShowForm(false);
    } catch (err) {
      setFeedback({ type: "error", message: apiErrorMessage(err, "Não foi possível cadastrar o caminhão") });
    }
  }

  return (
    <div>
      <PageHeader
        title="Caminhões"
        subtitle="Gerencie sua frota de caminhões pipa"
        action={
          <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
            {showForm ? "Cancelar" : "+ Cadastrar caminhão"}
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
                <label className="form-label">Placa</label>
                <input className="form-input" {...register("placa")} />
                {errors.placa && <p className="form-error">{errors.placa.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label">Modelo</label>
                <input className="form-input" {...register("modelo")} />
                {errors.modelo && <p className="form-error">{errors.modelo.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label">Capacidade (litros)</label>
                <input className="form-input" type="number" {...register("capacidadeLitros")} />
                {errors.capacidadeLitros && <p className="form-error">{errors.capacidadeLitros.message}</p>}
              </div>
              <div className="form-group">
                <label className="form-label">Tipos de água transportados</label>
                <select className="form-select" multiple {...register("tiposAgua")}>
                  <option value={TipoAgua.POTAVEL}>Potável</option>
                  <option value={TipoAgua.PISCINA}>Piscina</option>
                </select>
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
        {!isLoading && (!caminhoes || caminhoes.length === 0) && <EmptyState title="Nenhum caminhão cadastrado" />}
        {!isLoading && caminhoes && caminhoes.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Placa</th>
                <th>Modelo</th>
                <th>Capacidade</th>
                <th>Tipos</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {caminhoes.map((c: any) => (
                <tr key={c.id}>
                  <td>{c.placa}</td>
                  <td>{c.modelo}</td>
                  <td>{c.capacidadeLitros}L</td>
                  <td>{c.tiposAgua.join(", ")}</td>
                  <td>
                    <StatusBadge status={c.status} />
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

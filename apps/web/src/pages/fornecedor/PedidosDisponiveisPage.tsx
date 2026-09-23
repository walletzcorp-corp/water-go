import { Fragment, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { novaCotacaoSchema, NovaCotacaoInput } from "@watergo/validation";
import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState, ErrorBanner } from "@/components/Feedback";
import { apiErrorMessage } from "@/lib/api-client";
import { useCriarCotacao, usePedidos } from "@/lib/api-hooks";
import { formatDateOnly } from "@/lib/format";

function CotarForm({ pedidoId, onDone }: { pedidoId: string; onDone: () => void }) {
  const criar = useCriarCotacao(pedidoId);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<NovaCotacaoInput>({ resolver: zodResolver(novaCotacaoSchema) });

  async function onSubmit(data: NovaCotacaoInput) {
    setError(null);
    try {
      await criar.mutateAsync(data);
      onDone();
    } catch (err) {
      setError(apiErrorMessage(err, "Não foi possível enviar a cotação"));
    }
  }

  return (
    <tr>
      <td colSpan={5}>
        {error && <ErrorBanner message={error} />}
        <form onSubmit={handleSubmit(onSubmit)} className="flex gap-3 items-center" noValidate>
          <div>
            <input className="form-input" type="number" step="0.01" placeholder="Preço (R$)" {...register("preco")} />
            {errors.preco && <p className="form-error">{errors.preco.message}</p>}
          </div>
          <div>
            <input className="form-input" type="datetime-local" {...register("previsaoEntrega")} />
          </div>
          <div style={{ flex: 1 }}>
            <input className="form-input" placeholder="Mensagem (opcional)" {...register("mensagem")} />
          </div>
          <button className="btn btn-primary btn-sm" type="submit" disabled={criar.isPending}>
            {criar.isPending ? "Enviando..." : "Enviar cotação"}
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onDone}>
            Cancelar
          </button>
        </form>
      </td>
    </tr>
  );
}

export default function PedidosDisponiveisPage() {
  const { data: pedidos, isLoading } = usePedidos();
  const [cotandoId, setCotandoId] = useState<string | null>(null);

  return (
    <div>
      <PageHeader title="Pedidos disponíveis" subtitle="Solicitações abertas aguardando cotação" />
      <div className="card">
        {isLoading && <LoadingState />}
        {!isLoading && (!pedidos || pedidos.length === 0) && (
          <EmptyState title="Nenhum pedido disponível no momento" />
        )}
        {!isLoading && pedidos && pedidos.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Quantidade</th>
                <th>Entrega desejada</th>
                <th>Observações</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((p: any) => (
                <Fragment key={p.id}>
                  <tr>
                    <td>{p.tipoAgua}</td>
                    <td>{p.quantidadeLitros}L</td>
                    <td>{formatDateOnly(p.dataEntrega)}</td>
                    <td>{p.observacoes ?? "-"}</td>
                    <td>
                      {cotandoId !== p.id && (
                        <button className="btn btn-primary btn-sm" onClick={() => setCotandoId(p.id)}>
                          Enviar cotação
                        </button>
                      )}
                    </td>
                  </tr>
                  {cotandoId === p.id && <CotarForm pedidoId={p.id} onDone={() => setCotandoId(null)} />}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

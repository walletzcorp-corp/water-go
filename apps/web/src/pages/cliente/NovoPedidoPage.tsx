import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { enderecoSchema, EnderecoInput, novoPedidoSchema, NovoPedidoInput } from "@watergo/validation";
import { TipoAgua } from "@watergo/contracts";
import { PageHeader } from "@/components/PageHeader";
import { ErrorBanner } from "@/components/Feedback";
import { apiErrorMessage } from "@/lib/api-client";
import { useCreateEndereco, useCreatePedido, useEnderecos } from "@/lib/api-hooks";

export default function NovoPedidoPage() {
  const navigate = useNavigate();
  const { data: enderecos, isLoading: loadingEnderecos } = useEnderecos();
  const createEndereco = useCreateEndereco();
  const createPedido = useCreatePedido();

  const [showNovoEndereco, setShowNovoEndereco] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const enderecoForm = useForm<EnderecoInput>({ resolver: zodResolver(enderecoSchema) });
  const pedidoForm = useForm<NovoPedidoInput>({
    resolver: zodResolver(novoPedidoSchema),
    defaultValues: { tipoAgua: TipoAgua.POTAVEL },
  });

  async function onCreateEndereco(data: EnderecoInput) {
    setServerError(null);
    try {
      const endereco = await createEndereco.mutateAsync(data);
      pedidoForm.setValue("enderecoId", endereco.id);
      setShowNovoEndereco(false);
      enderecoForm.reset();
    } catch (err) {
      setServerError(apiErrorMessage(err, "Não foi possível salvar o endereço"));
    }
  }

  async function onCreatePedido(data: NovoPedidoInput) {
    setServerError(null);
    try {
      const pedido = await createPedido.mutateAsync(data);
      navigate(`/cliente/pedidos/${pedido.id}`);
    } catch (err) {
      setServerError(apiErrorMessage(err, "Não foi possível criar o pedido"));
    }
  }

  return (
    <div>
      <PageHeader title="Nova solicitação" subtitle="Peça água potável ou para piscina" />

      {serverError && <ErrorBanner message={serverError} />}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>1. Endereço de entrega</h3>

        {loadingEnderecos ? (
          <p className="text-muted">Carregando endereços...</p>
        ) : (
          <div className="form-group">
            <select className="form-select" {...pedidoForm.register("enderecoId")}>
              <option value="">Selecione um endereço</option>
              {enderecos?.map((e: any) => (
                <option key={e.id} value={e.id}>
                  {e.label} — {e.logradouro}, {e.numero}
                </option>
              ))}
            </select>
            {pedidoForm.formState.errors.enderecoId && (
              <p className="form-error">{pedidoForm.formState.errors.enderecoId.message}</p>
            )}
          </div>
        )}

        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowNovoEndereco((s) => !s)}>
          {showNovoEndereco ? "Cancelar" : "+ Cadastrar novo endereço"}
        </button>

        {showNovoEndereco && (
          <form onSubmit={enderecoForm.handleSubmit(onCreateEndereco)} className="mt-4" noValidate>
            <div className="grid grid-cols-2">
              <div className="form-group">
                <label className="form-label">Identificação (ex: Casa)</label>
                <input className="form-input" {...enderecoForm.register("label")} />
              </div>
              <div className="form-group">
                <label className="form-label">CEP</label>
                <input className="form-input" {...enderecoForm.register("cep")} />
              </div>
              <div className="form-group">
                <label className="form-label">Logradouro</label>
                <input className="form-input" {...enderecoForm.register("logradouro")} />
              </div>
              <div className="form-group">
                <label className="form-label">Número</label>
                <input className="form-input" {...enderecoForm.register("numero")} />
              </div>
              <div className="form-group">
                <label className="form-label">Bairro</label>
                <input className="form-input" {...enderecoForm.register("bairro")} />
              </div>
              <div className="form-group">
                <label className="form-label">Cidade</label>
                <input className="form-input" {...enderecoForm.register("cidade")} />
              </div>
              <div className="form-group">
                <label className="form-label">UF</label>
                <input className="form-input" maxLength={2} {...enderecoForm.register("estado")} />
              </div>
            </div>
            <button className="btn btn-primary btn-sm" type="submit" disabled={createEndereco.isPending}>
              {createEndereco.isPending ? "Salvando..." : "Salvar endereço"}
            </button>
          </form>
        )}
      </div>

      <form onSubmit={pedidoForm.handleSubmit(onCreatePedido)} noValidate>
        <div className="card mt-4">
          <h3 style={{ marginTop: 0 }}>2. Detalhes do pedido</h3>
          <div className="grid grid-cols-2">
            <div className="form-group">
              <label className="form-label">Tipo de água</label>
              <select className="form-select" {...pedidoForm.register("tipoAgua")}>
                <option value={TipoAgua.POTAVEL}>Potável</option>
                <option value={TipoAgua.PISCINA}>Piscina</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Quantidade (litros)</label>
              <input className="form-input" type="number" {...pedidoForm.register("quantidadeLitros")} />
              {pedidoForm.formState.errors.quantidadeLitros && (
                <p className="form-error">{pedidoForm.formState.errors.quantidadeLitros.message}</p>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Data desejada de entrega</label>
              <input className="form-input" type="date" {...pedidoForm.register("dataEntrega")} />
              {pedidoForm.formState.errors.dataEntrega && (
                <p className="form-error">{pedidoForm.formState.errors.dataEntrega.message}</p>
              )}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Observações (opcional)</label>
            <textarea className="form-textarea" rows={3} {...pedidoForm.register("observacoes")} />
          </div>

          <button className="btn btn-primary" type="submit" disabled={createPedido.isPending}>
            {createPedido.isPending ? "Enviando..." : "Solicitar cotações"}
          </button>
        </div>
      </form>
    </div>
  );
}

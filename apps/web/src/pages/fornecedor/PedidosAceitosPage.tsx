import { Fragment, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState, ErrorBanner } from "@/components/Feedback";
import { StatusBadge } from "@/components/StatusBadge";
import { apiErrorMessage } from "@/lib/api-client";
import {
  useAtribuirEntrega,
  useCaminhoes,
  useConfirmarPedido,
  useEntregaPorPedido,
  useMeusAtendimentos,
  useMotoristas,
} from "@/lib/api-hooks";

function AtribuirForm({ pedidoId, onDone }: { pedidoId: string; onDone: () => void }) {
  const { data: motoristas } = useMotoristas();
  const { data: caminhoes } = useCaminhoes();
  const atribuir = useAtribuirEntrega(pedidoId);
  const [motoristaId, setMotoristaId] = useState("");
  const [caminhaoId, setCaminhaoId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const motoristasAtivos = motoristas?.filter((m: any) => m.status === "ATIVO") ?? [];
  const caminhoesDisponiveis = caminhoes?.filter((c: any) => c.status === "DISPONIVEL") ?? [];

  async function onSubmit() {
    setError(null);
    if (!motoristaId || !caminhaoId) {
      setError("Selecione motorista e caminhão");
      return;
    }
    try {
      await atribuir.mutateAsync({ motoristaId, caminhaoId });
      onDone();
    } catch (err) {
      setError(apiErrorMessage(err, "Não foi possível atribuir a entrega"));
    }
  }

  return (
    <tr>
      <td colSpan={4}>
        {error && <ErrorBanner message={error} />}
        <div className="flex gap-3 items-center">
          <select className="form-select" value={motoristaId} onChange={(e) => setMotoristaId(e.target.value)}>
            <option value="">Motorista</option>
            {motoristasAtivos.map((m: any) => (
              <option key={m.id} value={m.id}>
                {m.telefone}
              </option>
            ))}
          </select>
          <select className="form-select" value={caminhaoId} onChange={(e) => setCaminhaoId(e.target.value)}>
            <option value="">Caminhão</option>
            {caminhoesDisponiveis.map((c: any) => (
              <option key={c.id} value={c.id}>
                {c.placa} — {c.modelo}
              </option>
            ))}
          </select>
          <button className="btn btn-primary btn-sm" onClick={onSubmit} disabled={atribuir.isPending}>
            Atribuir
          </button>
          <button className="btn btn-secondary btn-sm" onClick={onDone}>
            Cancelar
          </button>
        </div>
      </td>
    </tr>
  );
}

function LinhaPedido({ pedido }: { pedido: any }) {
  const confirmar = useConfirmarPedido();
  const { data: entrega } = useEntregaPorPedido(pedido.status !== "COTACAO_SELECIONADA" ? pedido.id : undefined);
  const [atribuindo, setAtribuindo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onConfirmar() {
    setError(null);
    try {
      await confirmar.mutateAsync(pedido.id);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }

  return (
    <Fragment>
      <tr>
        <td>{pedido.tipoAgua}</td>
        <td>{pedido.quantidadeLitros}L</td>
        <td>
          <StatusBadge status={pedido.status} />
        </td>
        <td>
          {error && <span className="form-error">{error}</span>}
          {pedido.status === "COTACAO_SELECIONADA" && (
            <button className="btn btn-primary btn-sm" onClick={onConfirmar} disabled={confirmar.isPending}>
              Confirmar pedido
            </button>
          )}
          {pedido.status === "CONFIRMADO" && !entrega && !atribuindo && (
            <button className="btn btn-primary btn-sm" onClick={() => setAtribuindo(true)}>
              Atribuir motorista/caminhão
            </button>
          )}
          {pedido.status === "EM_ENTREGA" && <span className="text-sm text-muted">Entrega em andamento</span>}
          {pedido.status === "CONCLUIDO" && <span className="text-sm text-muted">Concluído</span>}
        </td>
      </tr>
      {atribuindo && <AtribuirForm pedidoId={pedido.id} onDone={() => setAtribuindo(false)} />}
    </Fragment>
  );
}

export default function PedidosAceitosPage() {
  const { data: pedidos, isLoading } = useMeusAtendimentos();

  return (
    <div>
      <PageHeader title="Pedidos aceitos" subtitle="Pedidos em que sua cotação foi selecionada" />
      <div className="card">
        {isLoading && <LoadingState />}
        {!isLoading && (!pedidos || pedidos.length === 0) && <EmptyState title="Nenhum pedido aceito ainda" />}
        {!isLoading && pedidos && pedidos.length > 0 && (
          <table className="table">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Quantidade</th>
                <th>Status</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((p: any) => (
                <LinhaPedido key={p.id} pedido={p} />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

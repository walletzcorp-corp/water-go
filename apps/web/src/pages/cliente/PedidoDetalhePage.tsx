import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { SocketEvent } from "@watergo/contracts";
import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState, ErrorBanner, SuccessBanner } from "@/components/Feedback";
import { StatusBadge } from "@/components/StatusBadge";
import { LiveTrackingMap } from "@/components/LiveTrackingMap";
import { getSocket } from "@/lib/socket";
import { apiErrorMessage } from "@/lib/api-client";
import { formatDateOnly } from "@/lib/format";
import {
  useAvaliacao,
  useAvaliarEntrega,
  useCancelarPedido,
  useComprovante,
  useCotacoes,
  useEntregaPorPedido,
  usePedido,
  useSelecionarCotacao,
} from "@/lib/api-hooks";

export default function PedidoDetalhePage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { data: pedido, isLoading } = usePedido(id);
  const { data: cotacoes } = useCotacoes(id);
  const { data: entrega } = useEntregaPorPedido(id);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; message: string } | null>(null);

  const selecionar = useSelecionarCotacao(id!);
  const cancelar = useCancelarPedido();

  useEffect(() => {
    if (!id) return;
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    socket.emit("pedido.subscribe", id);

    const refresh = () => {
      qc.invalidateQueries({ queryKey: ["cotacoes", id] });
      qc.invalidateQueries({ queryKey: ["pedidos", id] });
      qc.invalidateQueries({ queryKey: ["entrega-por-pedido", id] });
    };
    socket.on(SocketEvent.COTACAO_CRIADA, refresh);
    socket.on(SocketEvent.ENTREGA_CRIADA, refresh);
    socket.on(SocketEvent.ENTREGA_STATUS, refresh);
    socket.on(SocketEvent.ENTREGA_FINALIZADA, refresh);
    return () => {
      socket.off(SocketEvent.COTACAO_CRIADA, refresh);
      socket.off(SocketEvent.ENTREGA_CRIADA, refresh);
      socket.off(SocketEvent.ENTREGA_STATUS, refresh);
      socket.off(SocketEvent.ENTREGA_FINALIZADA, refresh);
    };
  }, [id, qc]);

  if (isLoading || !pedido) return <LoadingState />;

  async function onSelecionar(cotacaoId: string) {
    setFeedback(null);
    try {
      await selecionar.mutateAsync(cotacaoId);
      setFeedback({ type: "success", message: "Cotação selecionada com sucesso!" });
    } catch (err) {
      setFeedback({ type: "error", message: apiErrorMessage(err, "Não foi possível selecionar esta cotação") });
    }
  }

  async function onCancelar() {
    if (!confirm("Deseja realmente cancelar este pedido?")) return;
    try {
      await cancelar.mutateAsync(pedido.id);
    } catch (err) {
      setFeedback({ type: "error", message: apiErrorMessage(err) });
    }
  }

  return (
    <div>
      <PageHeader
        title={`Pedido de ${pedido.tipoAgua === "POTAVEL" ? "água potável" : "água para piscina"}`}
        subtitle={`${pedido.quantidadeLitros}L · Entrega prevista em ${formatDateOnly(pedido.dataEntrega)}`}
        action={<StatusBadge status={pedido.status} />}
      />

      {feedback?.type === "error" && <ErrorBanner message={feedback.message} />}
      {feedback?.type === "success" && <SuccessBanner message={feedback.message} />}

      {pedido.status === "ABERTO" && (
        <div className="card">
          <div className="flex justify-between items-center">
            <h3 style={{ margin: 0 }}>Cotações recebidas</h3>
            <button className="btn btn-secondary btn-sm" onClick={onCancelar} disabled={cancelar.isPending}>
              Cancelar pedido
            </button>
          </div>
          {(!cotacoes || cotacoes.length === 0) && (
            <EmptyState
              title="Aguardando cotações"
              description="Assim que um fornecedor enviar uma cotação, ela aparecerá aqui automaticamente."
            />
          )}
          {cotacoes && cotacoes.length > 0 && (
            <table className="table mt-4">
              <thead>
                <tr>
                  <th>Preço</th>
                  <th>Previsão</th>
                  <th>Mensagem</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {cotacoes
                  .filter((c: any) => ["ENVIADA", "ATUALIZADA"].includes(c.status))
                  .map((c: any) => (
                    <tr key={c.id}>
                      <td>R$ {Number(c.preco).toFixed(2)}</td>
                      <td>{new Date(c.previsaoEntrega).toLocaleString("pt-BR")}</td>
                      <td>{c.mensagem ?? "-"}</td>
                      <td>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => onSelecionar(c.id)}
                          disabled={selecionar.isPending}
                        >
                          Selecionar
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {pedido.status !== "ABERTO" && pedido.status !== "CANCELADO" && (
        <div className="card mt-4">
          <h3 style={{ marginTop: 0 }}>Acompanhamento da entrega</h3>
          {!entrega && (
            <EmptyState
              title="Aguardando o fornecedor atribuir motorista e caminhão"
              description="Você será notificado assim que a entrega for iniciada."
            />
          )}
          {entrega && (
            <>
              <div className="flex items-center gap-3 mt-2">
                <StatusBadge status={entrega.status} />
                {entrega.chegadaEm && (
                  <span className="text-sm text-muted">
                    Chegada: {new Date(entrega.chegadaEm).toLocaleString("pt-BR")}
                  </span>
                )}
              </div>

              {entrega.status === "EM_DESLOCAMENTO" && (
                <div className="mt-4">
                  <LiveTrackingMap entregaId={entrega.id} />
                </div>
              )}

              {entrega.status === "FINALIZADO" && <ComprovanteEAvaliacao entregaId={entrega.id} />}
            </>
          )}
        </div>
      )}

      {pedido.observacoes && (
        <div className="card mt-4">
          <h3 style={{ marginTop: 0 }}>Observações</h3>
          <p>{pedido.observacoes}</p>
        </div>
      )}
    </div>
  );
}

function ComprovanteEAvaliacao({ entregaId }: { entregaId: string }) {
  const { data: comprovante, isLoading } = useComprovante(entregaId, true);
  const { data: avaliacao } = useAvaliacao(entregaId);
  const avaliar = useAvaliarEntrega(entregaId);
  const [nota, setNota] = useState(5);
  const [comentario, setComentario] = useState("");
  const [enviado, setEnviado] = useState(false);

  if (isLoading) return <LoadingState label="Gerando comprovante..." />;
  if (!comprovante) return null;

  return (
    <div className="mt-4">
      <h4>Comprovante {comprovante.numero}</h4>
      <div className="grid grid-cols-2 text-sm">
        <div>
          <strong>Fornecedor:</strong> {comprovante.fornecedor.nome}
        </div>
        <div>
          <strong>Motorista:</strong> {comprovante.motorista.nome}
        </div>
        <div>
          <strong>Caminhão:</strong> {comprovante.caminhao.placa} ({comprovante.caminhao.modelo})
        </div>
        <div>
          <strong>Concluída em:</strong>{" "}
          {comprovante.finalizadaEm && new Date(comprovante.finalizadaEm).toLocaleString("pt-BR")}
        </div>
      </div>

      {comprovante.fotos.length > 0 && (
        <div className="flex gap-2 mt-2" style={{ flexWrap: "wrap" }}>
          {comprovante.fotos.map((f: any) => (
            <img
              key={f.id}
              src={`${import.meta.env.VITE_API_URL}${f.url}`}
              alt={f.tipo}
              style={{ width: 100, height: 100, objectFit: "cover", borderRadius: 8 }}
            />
          ))}
        </div>
      )}

      {comprovante.assinatura && (
        <div className="mt-2">
          <p className="text-sm text-muted">Assinatura de {comprovante.assinatura.clienteNome}</p>
          <img
            src={`${import.meta.env.VITE_API_URL}${comprovante.assinatura.arquivoUrl}`}
            alt="assinatura"
            style={{ maxWidth: 200, border: "1px solid var(--color-border)", borderRadius: 8, background: "#fff" }}
          />
        </div>
      )}

      <div className="mt-4">
        {avaliacao ? (
          <p className="text-sm text-muted">Você avaliou esta entrega com nota {avaliacao.nota}/5.</p>
        ) : enviado ? (
          <SuccessBanner message="Avaliação enviada. Obrigado pelo feedback!" />
        ) : (
          <div>
            <h4>Avalie esta entrega</h4>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`btn btn-sm ${nota === n ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setNota(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <textarea
              className="form-textarea mt-2"
              rows={2}
              placeholder="Comentário (opcional)"
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
            />
            <button
              className="btn btn-primary btn-sm mt-2"
              disabled={avaliar.isPending}
              onClick={async () => {
                await avaliar.mutateAsync({ nota, comentario: comentario || undefined });
                setEnviado(true);
              }}
            >
              Enviar avaliação
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

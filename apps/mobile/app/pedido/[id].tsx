import { useEffect, useState } from "react";
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { SocketEvent } from "@watergo/contracts";
import {
  Card,
  EmptyState,
  ErrorBanner,
  LeafletMap,
  PrimaryButton,
  SectionTitle,
  Skeleton,
  StatusPill,
  SuccessBanner,
  colors,
  PEDIDO_STATUS_LABELS,
  PEDIDO_STATUS_TONES,
  ENTREGA_STATUS_LABELS,
  ENTREGA_STATUS_TONES,
} from "@watergo/mobile-ui";
import { getSocket } from "@/lib/socket";
import { apiErrorMessage, apiFileUrl } from "@/lib/api-client";
import { formatDateOnly } from "@/lib/format";
import {
  useAvaliacao,
  useAvaliarEntrega,
  useCancelarPedido,
  useComprovante,
  useCotacoes,
  useEnderecoEntrega,
  useEntregaPorPedido,
  useEta,
  usePedido,
  useResumoEntrega,
  useSelecionarCotacao,
  useUltimaPosicao,
} from "@/lib/api-hooks";

export default function PedidoDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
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

  if (isLoading || !pedido) {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ headerShown: true, title: "Pedido" }} />
        <View style={{ padding: 16 }}>
          <Skeleton height={80} />
        </View>
      </View>
    );
  }

  async function onSelecionar(cotacaoId: string) {
    setFeedback(null);
    try {
      await selecionar.mutateAsync(cotacaoId);
      setFeedback({ type: "success", message: "Cotação selecionada com sucesso!" });
    } catch (err) {
      setFeedback({ type: "error", message: apiErrorMessage(err, "Não foi possível selecionar esta cotação") });
    }
  }

  function onCancelar() {
    Alert.alert("Cancelar pedido", "Deseja realmente cancelar este pedido?", [
      { text: "Voltar", style: "cancel" },
      {
        text: "Cancelar pedido",
        style: "destructive",
        onPress: async () => {
          try {
            await cancelar.mutateAsync(pedido.id);
          } catch (err) {
            setFeedback({ type: "error", message: apiErrorMessage(err) });
          }
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16 }}>
      <Stack.Screen
        options={{ headerShown: true, title: `Pedido #${pedido.id.slice(-6).toUpperCase()}` }}
      />

      {feedback?.type === "error" && <ErrorBanner message={feedback.message} />}
      {feedback?.type === "success" && <SuccessBanner message={feedback.message} />}

      <Card>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>
              {pedido.tipoAgua === "POTAVEL" ? "Água potável" : "Água para piscina"}
            </Text>
            <Text style={styles.sub}>
              {pedido.quantidadeLitros}L · Entrega prevista em {formatDateOnly(pedido.dataEntrega)}
            </Text>
          </View>
          <StatusPill label={PEDIDO_STATUS_LABELS[pedido.status] ?? pedido.status} tone={PEDIDO_STATUS_TONES[pedido.status]} />
        </View>
      </Card>

      {pedido.status === "ABERTO" && (
        <Card>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <SectionTitle>Cotações recebidas</SectionTitle>
            <Pressable onPress={onCancelar}>
              <Text style={styles.cancelLink}>Cancelar pedido</Text>
            </Pressable>
          </View>

          {(!cotacoes || cotacoes.length === 0) && (
            <EmptyState
              title="Aguardando cotações"
              description="Assim que um fornecedor enviar uma cotação, ela aparecerá aqui automaticamente."
            />
          )}

          {cotacoes
            ?.filter((c: any) => ["ENVIADA", "ATUALIZADA"].includes(c.status))
            .map((c: any) => (
              <View key={c.id} style={styles.cotacaoRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cotacaoPreco}>R$ {Number(c.preco).toFixed(2)}</Text>
                  <Text style={styles.cotacaoSub}>
                    Previsão: {new Date(c.previsaoEntrega).toLocaleString("pt-BR")}
                  </Text>
                  {c.mensagem && <Text style={styles.cotacaoSub}>{c.mensagem}</Text>}
                </View>
                <PrimaryButton
                  label="Selecionar"
                  onPress={() => onSelecionar(c.id)}
                  loading={selecionar.isPending}
                />
              </View>
            ))}
        </Card>
      )}

      {pedido.status !== "ABERTO" && pedido.status !== "CANCELADO" && (
        <Card>
          <SectionTitle>Acompanhamento da entrega</SectionTitle>
          {!entrega && (
            <EmptyState
              title="Aguardando o fornecedor atribuir motorista e caminhão"
              description="Você será notificado assim que a entrega for iniciada."
            />
          )}
          {entrega && (
            <View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <StatusPill label={ENTREGA_STATUS_LABELS[entrega.status] ?? entrega.status} tone={ENTREGA_STATUS_TONES[entrega.status]} />
                {entrega.chegadaEm && (
                  <Text style={styles.sub}>Chegada: {new Date(entrega.chegadaEm).toLocaleString("pt-BR")}</Text>
                )}
              </View>

              {entrega.status === "EM_DESLOCAMENTO" && <MapaAcompanhamento entregaId={entrega.id} />}

              {entrega.status === "FINALIZADO" && <ComprovanteEAvaliacao entregaId={entrega.id} />}
            </View>
          )}
        </Card>
      )}

      {pedido.observacoes && (
        <Card>
          <SectionTitle>Observações</SectionTitle>
          <Text style={{ color: colors.text }}>{pedido.observacoes}</Text>
        </Card>
      )}
    </ScrollView>
  );
}

function MapaAcompanhamento({ entregaId }: { entregaId: string }) {
  const { data: enderecoEntrega } = useEnderecoEntrega(entregaId);
  const { data: ultimaPosicao } = useUltimaPosicao(entregaId, true);
  const { data: resumo } = useResumoEntrega(entregaId, true);
  const [position, setPosition] = useState<{ latitude: number; longitude: number } | null>(null);
  const [driverId, setDriverId] = useState<string | undefined>(undefined);

  const { data: eta } = useEta(driverId, Boolean(driverId));

  useEffect(() => {
    if (ultimaPosicao?.latitude != null && ultimaPosicao?.longitude != null) {
      setPosition({ latitude: ultimaPosicao.latitude, longitude: ultimaPosicao.longitude });
    }
    if (ultimaPosicao?.motoristaId) {
      setDriverId(ultimaPosicao.motoristaId);
    }
  }, [ultimaPosicao]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    socket.emit("entrega.subscribe", entregaId);

    function onLocation(payload: any) {
      if (payload.entregaId === entregaId) {
        setPosition({ latitude: payload.latitude, longitude: payload.longitude });
        if (payload.motoristaId) setDriverId(payload.motoristaId);
      }
    }
    socket.on(SocketEvent.MOTORISTA_LOCATION, onLocation);
    return () => {
      socket.off(SocketEvent.MOTORISTA_LOCATION, onLocation);
    };
  }, [entregaId]);

  if (!position) {
    return (
      <View style={{ marginTop: 8 }}>
        <Text style={styles.sub}>Aguardando o motorista iniciar o deslocamento...</Text>
      </View>
    );
  }

  return (
    <View style={{ marginTop: 8 }}>
      {resumo && (
        <View style={{ marginBottom: 8 }}>
          <InfoLine label="Motorista" value={resumo.motorista.nome} />
          <InfoLine label="Veículo" value={`${resumo.caminhao.placa} (${resumo.caminhao.modelo})`} />
          {eta && (
            <InfoLine
              label="Chegada estimada"
              value={`${formatDuration(eta.durationSeconds)} · ${formatDistance(eta.distanceMeters)}`}
            />
          )}
        </View>
      )}
      <LeafletMap
        markers={[{ id: "motorista", latitude: position.latitude, longitude: position.longitude, label: "Caminhão a caminho" }]}
        height={240}
      />
      {enderecoEntrega && (
        <Text style={[styles.sub, { marginTop: 8 }]}>
          Destino: {enderecoEntrega.logradouro}, {enderecoEntrega.numero} - {enderecoEntrega.bairro}
        </Text>
      )}
    </View>
  );
}

function formatDuration(seconds: number): string {
  const minutos = Math.round(seconds / 60);
  if (minutos < 1) return "menos de 1 min";
  if (minutos < 60) return `~${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return `~${horas}h${resto > 0 ? ` ${resto}min` : ""}`;
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function ComprovanteEAvaliacao({ entregaId }: { entregaId: string }) {
  const { data: comprovante, isLoading } = useComprovante(entregaId, true);
  const { data: avaliacao } = useAvaliacao(entregaId);
  const avaliar = useAvaliarEntrega(entregaId);
  const [nota, setNota] = useState(5);
  const [comentario, setComentario] = useState("");
  const [enviado, setEnviado] = useState(false);

  if (isLoading) {
    return <Skeleton height={60} />;
  }
  if (!comprovante) return null;

  return (
    <View style={{ marginTop: 8 }}>
      <Text style={styles.comprovanteNumero}>Comprovante {comprovante.numero}</Text>
      <View style={{ marginTop: 8 }}>
        <InfoLine label="Fornecedor" value={comprovante.fornecedor.nome} />
        <InfoLine label="Motorista" value={comprovante.motorista.nome} />
        <InfoLine label="Caminhão" value={`${comprovante.caminhao.placa} (${comprovante.caminhao.modelo})`} />
        {comprovante.finalizadaEm && (
          <InfoLine label="Concluída em" value={new Date(comprovante.finalizadaEm).toLocaleString("pt-BR")} />
        )}
      </View>

      {comprovante.fotos.length > 0 && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
          {comprovante.fotos.map((f: any) => (
            <Image key={f.id} source={{ uri: apiFileUrl(f.url) }} style={styles.fotoThumb} />
          ))}
        </View>
      )}

      {comprovante.assinatura && (
        <View style={{ marginTop: 10 }}>
          <Text style={styles.sub}>Assinatura de {comprovante.assinatura.clienteNome}</Text>
          <Image source={{ uri: apiFileUrl(comprovante.assinatura.arquivoUrl) }} style={styles.assinaturaImg} />
        </View>
      )}

      <View style={{ marginTop: 16 }}>
        {avaliacao ? (
          <Text style={styles.sub}>Você avaliou esta entrega com nota {avaliacao.nota}/5.</Text>
        ) : enviado ? (
          <SuccessBanner message="Avaliação enviada. Obrigado pelo feedback!" />
        ) : (
          <View>
            <SectionTitle>Avalie esta entrega</SectionTitle>
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable key={n} onPress={() => setNota(n)} style={[styles.notaButton, nota === n && styles.notaButtonSelected]}>
                  <Text style={[styles.notaButtonText, nota === n && styles.notaButtonTextSelected]}>{n}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.comentarioInput}
              placeholder="Comentário (opcional)"
              value={comentario}
              onChangeText={setComentario}
              multiline
            />
            <PrimaryButton
              label="Enviar avaliação"
              loading={avaliar.isPending}
              onPress={async () => {
                await avaliar.mutateAsync({ nota, comentario: comentario || undefined });
                setEnviado(true);
              }}
            />
          </View>
        )}
      </View>
    </View>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 }}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  title: { fontSize: 16, fontWeight: "800", color: colors.text },
  sub: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  cancelLink: { color: colors.danger, fontSize: 12, fontWeight: "600" },
  cotacaoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
  },
  cotacaoPreco: { fontWeight: "800", fontSize: 16, color: colors.text },
  cotacaoSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  comprovanteNumero: { fontWeight: "800", fontSize: 15, color: colors.text },
  infoLabel: { color: colors.textMuted, fontSize: 12 },
  infoValue: { color: colors.text, fontSize: 12, fontWeight: "600" },
  fotoThumb: { width: 90, height: 90, borderRadius: 8 },
  assinaturaImg: { width: 200, height: 100, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: "#fff", marginTop: 6 },
  notaButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  notaButtonSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  notaButtonText: { fontWeight: "700", color: colors.text },
  notaButtonTextSelected: { color: "#fff" },
  comentarioInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 10,
    minHeight: 60,
    textAlignVertical: "top",
    marginBottom: 10,
    fontSize: 13,
  },
});

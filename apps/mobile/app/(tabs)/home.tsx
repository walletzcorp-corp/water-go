import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { SocketEvent } from "@watergo/contracts";
import {
  Card,
  EmptyState,
  PrimaryButton,
  SectionTitle,
  Skeleton,
  StatusPill,
  colors,
  PEDIDO_STATUS_LABELS,
  PEDIDO_STATUS_TONES,
} from "@watergo/mobile-ui";
import { useEntregaPorPedido, useEta, usePedidos, useResumoEntrega } from "@/lib/api-hooks";
import { useAuth } from "@/lib/auth-context";
import { formatDateOnly } from "@/lib/format";
import { getSocket } from "@/lib/socket";

export default function HomeScreen() {
  const { user } = useAuth();
  const { data: pedidos, isLoading } = usePedidos();

  const abertos = pedidos?.filter((p: any) => p.status === "ABERTO").length ?? 0;
  const emAndamento =
    pedidos?.filter((p: any) => ["COTACAO_SELECIONADA", "CONFIRMADO", "EM_ENTREGA"].includes(p.status)).length ?? 0;
  const concluidos = pedidos?.filter((p: any) => p.status === "CONCLUIDO").length ?? 0;
  const pedidoEmEntrega = pedidos?.find((p: any) => p.status === "EM_ENTREGA");

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.greeting}>Olá, {user?.nome?.split(" ")[0] ?? "cliente"} 👋</Text>
      <Text style={styles.subtitle}>Água na sua porta, sem complicação</Text>

      <View style={{ marginTop: 20 }}>
        <PrimaryButton label="+ Nova solicitação" onPress={() => router.push("/pedido/novo")} />
      </View>

      {pedidoEmEntrega && <PedidoACaminhoCard pedidoId={pedidoEmEntrega.id} />}

      <View style={styles.statsRow}>
        <StatBox label="Aguardando cotação" value={abertos} />
        <StatBox label="Em andamento" value={emAndamento} />
        <StatBox label="Concluídas" value={concluidos} />
      </View>

      <SectionTitle>Pedidos recentes</SectionTitle>
      {isLoading && (
        <Card>
          <Skeleton height={18} width="60%" />
          <View style={{ height: 10 }} />
          <Skeleton height={14} width="40%" />
        </Card>
      )}
      {!isLoading && (!pedidos || pedidos.length === 0) && (
        <Card>
          <EmptyState title="Nenhum pedido ainda" description="Crie sua primeira solicitação de água." />
        </Card>
      )}
      {!isLoading &&
        pedidos?.slice(0, 5).map((p: any) => (
          <Pressable key={p.id} onPress={() => router.push(`/pedido/${p.id}`)}>
            <Card style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pedidoTitle}>
                    {p.tipoAgua === "POTAVEL" ? "Água potável" : "Água para piscina"} · {p.quantidadeLitros}L
                  </Text>
                  <Text style={styles.pedidoSub}>Entrega prevista: {formatDateOnly(p.dataEntrega)}</Text>
                </View>
                <StatusPill label={PEDIDO_STATUS_LABELS[p.status] ?? p.status} tone={PEDIDO_STATUS_TONES[p.status]} />
              </View>
            </Card>
          </Pressable>
        ))}
    </ScrollView>
  );
}

function PedidoACaminhoCard({ pedidoId }: { pedidoId: string }) {
  const { data: entrega } = useEntregaPorPedido(pedidoId);
  const emDeslocamento = entrega?.status === "EM_DESLOCAMENTO";
  const { data: resumo } = useResumoEntrega(entrega?.id, emDeslocamento);
  const [driverId, setDriverId] = useState<string | undefined>(undefined);
  const { data: eta } = useEta(driverId, Boolean(driverId) && emDeslocamento);

  useEffect(() => {
    if (!emDeslocamento || !entrega?.id) return;
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    socket.emit("entrega.subscribe", entrega.id);

    function onLocation(payload: any) {
      if (payload.entregaId === entrega.id && payload.motoristaId) {
        setDriverId(payload.motoristaId);
      }
    }
    socket.on(SocketEvent.MOTORISTA_LOCATION, onLocation);
    return () => {
      socket.off(SocketEvent.MOTORISTA_LOCATION, onLocation);
    };
  }, [emDeslocamento, entrega?.id]);

  if (!emDeslocamento) return null;

  return (
    <Pressable onPress={() => router.push(`/pedido/${pedidoId}`)}>
      <Card style={{ marginTop: 16, borderColor: colors.primary, borderWidth: 1.5 }}>
        <Text style={styles.aCaminhoTitle}>🚚 Seu pedido está a caminho</Text>
        {resumo && (
          <Text style={styles.aCaminhoSub}>
            {resumo.motorista.nome} · {resumo.caminhao.placa}
          </Text>
        )}
        {eta && (
          <Text style={styles.aCaminhoSub}>
            Chegada em ~{Math.max(1, Math.round(eta.durationSeconds / 60))} min
          </Text>
        )}
        {!resumo && <Text style={styles.aCaminhoSub}>Carregando detalhes...</Text>}
      </Card>
    </Pressable>
  );
}

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  greeting: { fontSize: 22, fontWeight: "800", color: colors.text },
  subtitle: { color: colors.textMuted, marginTop: 2, marginBottom: 4 },
  statsRow: { flexDirection: "row", gap: 10, marginTop: 20, marginBottom: 20 },
  statBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    alignItems: "center",
  },
  statValue: { fontSize: 22, fontWeight: "800", color: colors.primary },
  statLabel: { fontSize: 11, color: colors.textMuted, textAlign: "center", marginTop: 4 },
  pedidoTitle: { fontWeight: "700", fontSize: 14, color: colors.text },
  pedidoSub: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  aCaminhoTitle: { fontWeight: "800", fontSize: 14, color: colors.text },
  aCaminhoSub: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
});

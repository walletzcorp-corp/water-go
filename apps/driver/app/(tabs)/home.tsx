import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth-context";
import { useMinhasEntregas } from "@/lib/api-hooks";
import { getSocket } from "@/lib/socket";
import { Card, EmptyState, PrimaryButton, Screen, SectionTitle, StatusBadge } from "@/components/ui";
import { colors } from "@/theme/colors";

const ATIVOS = ["AGUARDANDO", "ACEITO", "EM_DESLOCAMENTO", "CHEGUEI", "DESCARREGANDO"];
const EM_VIAGEM = ["EM_DESLOCAMENTO", "CHEGUEI", "DESCARREGANDO"];

/**
 * Status operacional derivado, não apenas "está logado": considera se o
 * socket está conectado (atividade real) e se há uma entrega efetivamente
 * em execução — login sozinho não significa ONLINE.
 */
function useStatusOperacional(temEntregaAtiva: boolean): "ONLINE" | "OFFLINE" | "EM_ENTREGA" {
  const [conectado, setConectado] = useState(() => getSocket().connected);

  useEffect(() => {
    const socket = getSocket();
    const onConnect = () => setConectado(true);
    const onDisconnect = () => setConectado(false);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    setConectado(socket.connected);
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, []);

  if (temEntregaAtiva) return "EM_ENTREGA";
  return conectado ? "ONLINE" : "OFFLINE";
}

export default function HomeScreen() {
  const { user } = useAuth();
  const { data: entregas, isLoading } = useMinhasEntregas();

  const hoje = new Date().toDateString();
  const entregasDoDia = entregas?.filter((e: any) => new Date(e.createdAt).toDateString() === hoje) ?? [];
  const ativas = entregas?.filter((e: any) => ATIVOS.includes(e.status)) ?? [];
  const emViagem = entregas?.some((e: any) => EM_VIAGEM.includes(e.status)) ?? false;
  const proxima = ativas[0];
  const status = useStatusOperacional(emViagem);

  const statusCor = status === "EM_ENTREGA" ? colors.warning : status === "ONLINE" ? colors.success : colors.danger;
  const statusLabel = status === "EM_ENTREGA" ? "EM ENTREGA" : status;

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View>
            <Text style={{ fontSize: 22, fontWeight: "800", color: colors.text }}>Olá, {user?.nome?.split(" ")[0]}</Text>
            <Text style={{ color: colors.textMuted, marginBottom: 20 }}>Bem-vindo de volta</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: statusCor }} />
            <Text style={{ fontSize: 12, fontWeight: "700", color: colors.text }}>{statusLabel}</Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 12, marginBottom: 16 }}>
          <Card style={{ flex: 1 }}>
            <Text style={{ fontSize: 24, fontWeight: "800", color: colors.primary }}>{entregasDoDia.length}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Entregas hoje</Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Text style={{ fontSize: 24, fontWeight: "800", color: colors.primary }}>{ativas.length}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>Em andamento</Text>
          </Card>
        </View>

        <SectionTitle>Próxima entrega</SectionTitle>
        {!isLoading && !proxima && (
          <Card>
            <EmptyState title="Nenhuma entrega pendente" description="Novas entregas aparecerão aqui automaticamente." />
          </Card>
        )}
        {proxima && (
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <StatusBadge status={proxima.status} />
            </View>
            <Text style={{ color: colors.textMuted, marginBottom: 12 }}>
              Entrega #{proxima.id.slice(-6).toUpperCase()}
            </Text>
            <PrimaryButton label="Ver detalhes" onPress={() => router.push(`/entrega/${proxima.id}`)} />
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

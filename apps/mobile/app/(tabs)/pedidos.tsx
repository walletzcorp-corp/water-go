import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import {
  Card,
  EmptyState,
  PrimaryButton,
  Skeleton,
  StatusPill,
  colors,
  PEDIDO_STATUS_LABELS,
  PEDIDO_STATUS_TONES,
} from "@watergo/mobile-ui";
import { usePedidos } from "@/lib/api-hooks";
import { formatDateOnly } from "@/lib/format";

export default function PedidosScreen() {
  const { data: pedidos, isLoading, refetch, isRefetching } = usePedidos();

  return (
    <View style={styles.screen}>
      <FlatList
        data={pedidos ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16 }}
        refreshing={isRefetching}
        onRefresh={refetch}
        ListHeaderComponent={
          <View style={{ marginBottom: 16 }}>
            <PrimaryButton label="+ Nova solicitação" onPress={() => router.push("/pedido/novo")} />
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <Card>
              <Skeleton height={18} width="60%" />
            </Card>
          ) : (
            <Card>
              <EmptyState title="Nenhum pedido ainda" description="Crie sua primeira solicitação de água." />
            </Card>
          )
        }
        renderItem={({ item: p }) => (
          <Pressable onPress={() => router.push(`/pedido/${p.id}`)}>
            <Card style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>
                    {p.tipoAgua === "POTAVEL" ? "Água potável" : "Água para piscina"} · {p.quantidadeLitros}L
                  </Text>
                  <Text style={styles.sub}>Entrega prevista: {formatDateOnly(p.dataEntrega)}</Text>
                  {p.valor != null && <Text style={styles.sub}>Valor: R$ {Number(p.valor).toFixed(2)}</Text>}
                </View>
                <StatusPill label={PEDIDO_STATUS_LABELS[p.status] ?? p.status} tone={PEDIDO_STATUS_TONES[p.status]} />
              </View>
            </Card>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  title: { fontWeight: "700", fontSize: 14, color: colors.text },
  sub: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
});

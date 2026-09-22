import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { EntregaStatus } from "@watergo/contracts";
import { useMinhasEntregas } from "@/lib/api-hooks";
import { Card, EmptyState, Screen, SectionTitle, StatusBadge } from "@/components/ui";
import { colors } from "@/theme/colors";

const FINALIZADOS = [EntregaStatus.FINALIZADO, EntregaStatus.CANCELADO, EntregaStatus.RECUSADO];

export default function HistoricoScreen() {
  const { data: entregas, isLoading } = useMinhasEntregas();
  const finalizadas = entregas?.filter((e: any) => FINALIZADOS.includes(e.status)) ?? [];

  return (
    <Screen>
      <SectionTitle>Histórico</SectionTitle>
      {isLoading && <ActivityIndicator color={colors.primary} />}
      <FlatList
        data={finalizadas}
        keyExtractor={(item: any) => item.id}
        ListEmptyComponent={!isLoading ? <EmptyState title="Nenhuma entrega concluída ainda" /> : null}
        renderItem={({ item }: { item: any }) => (
          <Pressable onPress={() => router.push(`/entrega/${item.id}`)}>
            <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <Text style={{ fontWeight: "700" }}>#{item.id.slice(-6).toUpperCase()}</Text>
                <StatusBadge status={item.status} />
              </View>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                {new Date(item.finalizadaEm ?? item.createdAt).toLocaleDateString("pt-BR")}
              </Text>
            </Card>
          </Pressable>
        )}
      />
    </Screen>
  );
}

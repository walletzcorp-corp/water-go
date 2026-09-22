import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { router } from "expo-router";
import { EntregaStatus } from "@watergo/contracts";
import { useMinhasEntregas } from "@/lib/api-hooks";
import { Card, EmptyState, PrimaryButton, Screen, SectionTitle, StatusBadge } from "@/components/ui";
import { colors } from "@/theme/colors";

const FINALIZADOS = [EntregaStatus.FINALIZADO, EntregaStatus.CANCELADO, EntregaStatus.RECUSADO];

export default function EntregasScreen() {
  const { data: entregas, isLoading, refetch, isRefetching } = useMinhasEntregas();
  const ativas = entregas?.filter((e: any) => !FINALIZADOS.includes(e.status)) ?? [];

  return (
    <Screen>
      <SectionTitle>Minhas entregas</SectionTitle>
      {isLoading && <ActivityIndicator color={colors.primary} />}
      <FlatList
        data={ativas}
        keyExtractor={(item: any) => item.id}
        refreshing={isRefetching}
        onRefresh={refetch}
        ListEmptyComponent={
          !isLoading ? (
            <Card>
              <EmptyState title="Nenhuma entrega ativa" description="Novas entregas aparecerão aqui." />
            </Card>
          ) : null
        }
        renderItem={({ item }: { item: any }) => (
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
              <Text style={{ fontWeight: "700" }}>#{item.id.slice(-6).toUpperCase()}</Text>
              <StatusBadge status={item.status} />
            </View>
            <PrimaryButton label="Ver detalhes" onPress={() => router.push(`/entrega/${item.id}`)} />
          </Card>
        )}
      />
    </Screen>
  );
}

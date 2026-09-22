import { ActivityIndicator, Pressable, SectionList, Text, View } from "react-native";
import { router } from "expo-router";
import { useMinhasEntregas } from "@/lib/api-hooks";
import { Card, EmptyState, Screen, SectionTitle, StatusBadge } from "@/components/ui";
import { colors } from "@/theme/colors";

function agruparPorDia(entregas: any[]) {
  const grupos = new Map<string, any[]>();
  for (const e of entregas) {
    const dia = new Date(e.createdAt).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
    if (!grupos.has(dia)) grupos.set(dia, []);
    grupos.get(dia)!.push(e);
  }
  return Array.from(grupos.entries()).map(([title, data]) => ({ title, data }));
}

export default function AgendaScreen() {
  const { data: entregas, isLoading } = useMinhasEntregas();
  const sections = agruparPorDia(entregas ?? []);

  return (
    <Screen>
      <SectionTitle>Agenda</SectionTitle>
      {isLoading && <ActivityIndicator color={colors.primary} />}
      <SectionList
        sections={sections}
        keyExtractor={(item: any) => item.id}
        ListEmptyComponent={
          !isLoading ? <EmptyState title="Nenhuma entrega agendada" /> : null
        }
        renderSectionHeader={({ section }) => (
          <Text style={{ fontWeight: "700", color: colors.textMuted, marginTop: 12, marginBottom: 6, textTransform: "capitalize" }}>
            {section.title}
          </Text>
        )}
        renderItem={({ item }: { item: any }) => (
          <Pressable onPress={() => router.push(`/entrega/${item.id}`)}>
            <Card>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontWeight: "600" }}>#{item.id.slice(-6).toUpperCase()}</Text>
                <StatusBadge status={item.status} />
              </View>
            </Card>
          </Pressable>
        )}
      />
    </Screen>
  );
}

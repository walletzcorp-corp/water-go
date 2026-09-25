import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Card, EmptyState, Skeleton, colors } from "@watergo/mobile-ui";
import { useMarcarNotificacaoLida, useNotificacoes } from "@/lib/api-hooks";

const TIPO_LABELS: Record<string, string> = {
  PEDIDO_CRIADO: "Novo pedido",
  COTACAO_CRIADA: "Nova cotação",
  COTACAO_SELECIONADA: "Cotação selecionada",
  ENTREGA_ATRIBUIDA: "Entrega atribuída",
  ENTREGA_STATUS: "Atualização da entrega",
  ENTREGA_FINALIZADA: "Entrega finalizada",
  OCORRENCIA_REGISTRADA: "Ocorrência registrada",
};

export default function NotificacoesScreen() {
  const { data: notificacoes, isLoading, refetch, isRefetching } = useNotificacoes();
  const marcarLida = useMarcarNotificacaoLida();

  return (
    <View style={styles.screen}>
      <FlatList
        data={notificacoes ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16 }}
        refreshing={isRefetching}
        onRefresh={refetch}
        ListEmptyComponent={
          isLoading ? (
            <Card>
              <Skeleton height={16} width="70%" />
            </Card>
          ) : (
            <Card>
              <EmptyState title="Nenhuma notificação" description="Você será avisado sobre novidades nos seus pedidos aqui." />
            </Card>
          )
        }
        renderItem={({ item: n }) => (
          <Pressable onPress={() => !n.lida && marcarLida.mutate(n.id)}>
            <Card style={[styles.item, !n.lida && styles.itemNaoLida]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                {!n.lida && <View style={styles.dot} />}
                <Text style={styles.tipo}>{n.titulo ?? TIPO_LABELS[n.tipo] ?? n.tipo}</Text>
              </View>
              <Text style={styles.mensagem}>{n.mensagem}</Text>
              <Text style={styles.data}>{new Date(n.createdAt).toLocaleString("pt-BR")}</Text>
            </Card>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  item: { marginBottom: 10 },
  itemNaoLida: { borderColor: colors.primary },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  tipo: { fontWeight: "700", fontSize: 13, color: colors.text },
  mensagem: { color: colors.text, fontSize: 13, marginTop: 4 },
  data: { color: colors.textMuted, fontSize: 11, marginTop: 6 },
});

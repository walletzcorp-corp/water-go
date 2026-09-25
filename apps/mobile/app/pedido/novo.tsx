import { useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router, Stack } from "expo-router";
import DateTimePicker from "@react-native-community/datetimepicker";
import { TipoAgua } from "@watergo/contracts";
import { novoPedidoSchema } from "@watergo/validation";
import { Card, EmptyState, ErrorBanner, PrimaryButton, SectionTitle, colors } from "@watergo/mobile-ui";
import { useCreatePedido, useEnderecos } from "@/lib/api-hooks";
import { apiErrorMessage } from "@/lib/api-client";

export default function NovoPedidoScreen() {
  const { data: enderecos, isLoading: loadingEnderecos } = useEnderecos();
  const criarPedido = useCreatePedido();

  const [enderecoId, setEnderecoId] = useState<string>("");
  const [tipoAgua, setTipoAgua] = useState<TipoAgua>(TipoAgua.POTAVEL);
  const [quantidade, setQuantidade] = useState("");
  const [data, setData] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [observacoes, setObservacoes] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    const dataEntrega = data.toISOString().slice(0, 10);
    const parsed = novoPedidoSchema.safeParse({
      enderecoId,
      tipoAgua,
      quantidadeLitros: quantidade,
      dataEntrega,
      observacoes: observacoes || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dados inválidos");
      return;
    }
    try {
      const pedido = await criarPedido.mutateAsync(parsed.data);
      router.replace(`/pedido/${pedido.id}`);
    } catch (err) {
      setError(apiErrorMessage(err, "Não foi possível criar o pedido"));
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16 }}>
      <Stack.Screen options={{ headerShown: true, title: "Nova solicitação" }} />

      {error && <ErrorBanner message={error} />}

      <Card>
        <SectionTitle>1. Endereço de entrega</SectionTitle>
        {loadingEnderecos && <Text style={{ color: colors.textMuted }}>Carregando endereços...</Text>}
        {!loadingEnderecos && (!enderecos || enderecos.length === 0) && (
          <View>
            <EmptyState title="Nenhum endereço cadastrado" description="Cadastre um endereço antes de fazer um pedido." />
            <PrimaryButton label="Cadastrar endereço" variant="secondary" onPress={() => router.push("/perfil/enderecos")} />
          </View>
        )}
        {enderecos?.map((e: any) => (
          <Pressable key={e.id} onPress={() => setEnderecoId(e.id)} style={styles.enderecoOption}>
            <View style={[styles.radio, enderecoId === e.id && styles.radioSelected]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.enderecoLabel}>{e.label}</Text>
              <Text style={styles.enderecoSub}>
                {e.logradouro}, {e.numero} - {e.bairro}
              </Text>
            </View>
          </Pressable>
        ))}
      </Card>

      <Card>
        <SectionTitle>2. Detalhes do pedido</SectionTitle>

        <Text style={styles.label}>Tipo de água</Text>
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              label="Potável"
              variant={tipoAgua === TipoAgua.POTAVEL ? "primary" : "secondary"}
              onPress={() => setTipoAgua(TipoAgua.POTAVEL)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              label="Piscina"
              variant={tipoAgua === TipoAgua.PISCINA ? "primary" : "secondary"}
              onPress={() => setTipoAgua(TipoAgua.PISCINA)}
            />
          </View>
        </View>

        <Text style={styles.label}>Quantidade (litros)</Text>
        <TextInput
          style={styles.input}
          value={quantidade}
          onChangeText={setQuantidade}
          keyboardType="numeric"
          placeholder="Ex: 500"
        />

        <Text style={styles.label}>Data desejada de entrega</Text>
        <Pressable style={styles.input} onPress={() => setShowDatePicker(true)}>
          <Text>{data.toLocaleDateString("pt-BR")}</Text>
        </Pressable>
        {showDatePicker && (
          <DateTimePicker
            value={data}
            mode="date"
            minimumDate={new Date()}
            display={Platform.OS === "ios" ? "inline" : "default"}
            onChange={(_event, selected) => {
              setShowDatePicker(Platform.OS === "ios");
              if (selected) setData(selected);
            }}
          />
        )}

        <Text style={styles.label}>Observações (opcional)</Text>
        <TextInput
          style={[styles.input, { height: 80, textAlignVertical: "top" }]}
          value={observacoes}
          onChangeText={setObservacoes}
          multiline
          placeholder="Ex: portão azul, tocar interfone"
        />

        <View style={{ marginTop: 8 }}>
          <PrimaryButton
            label={criarPedido.isPending ? "Enviando..." : "Solicitar cotações"}
            onPress={onSubmit}
            loading={criarPedido.isPending}
            disabled={!enderecoId}
          />
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  label: { fontSize: 13, fontWeight: "600", color: colors.text, marginBottom: 6, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 4,
    justifyContent: "center",
  },
  enderecoOption: { flexDirection: "row", alignItems: "center", paddingVertical: 8, gap: 10 },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.border },
  radioSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  enderecoLabel: { fontWeight: "700", fontSize: 13, color: colors.text },
  enderecoSub: { fontSize: 12, color: colors.textMuted },
});

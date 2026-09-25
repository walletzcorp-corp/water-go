import { useState } from "react";
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Stack } from "expo-router";
import { Card, EmptyState, ErrorBanner, PrimaryButton, colors } from "@watergo/mobile-ui";
import { enderecoSchema } from "@watergo/validation";
import { useCreateEndereco, useEnderecos, useRemoverEndereco } from "@/lib/api-hooks";
import { apiErrorMessage } from "@/lib/api-client";
import { useCurrentLocation } from "@/hooks/useCurrentLocation";

const emptyForm = { label: "", logradouro: "", numero: "", complemento: "", bairro: "", cidade: "", estado: "", cep: "" };

export default function EnderecosScreen() {
  const { data: enderecos, isLoading } = useEnderecos();
  const criar = useCreateEndereco();
  const remover = useRemoverEndereco();
  const { getCurrentLocation, loading: locLoading, error: locError } = useCurrentLocation();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  function setField<K extends keyof typeof emptyForm>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onUsarLocalizacao() {
    const result = await getCurrentLocation();
    if (!result) return;
    setCoords({ latitude: result.latitude, longitude: result.longitude });
    if (result.endereco) {
      setForm((f) => ({
        ...f,
        logradouro: result.endereco?.street ?? f.logradouro,
        bairro: result.endereco?.district ?? f.bairro,
        cidade: result.endereco?.city ?? f.cidade,
        estado: result.endereco?.region?.slice(0, 2).toUpperCase() ?? f.estado,
        cep: result.endereco?.postalCode ?? f.cep,
      }));
    }
  }

  async function onSalvar() {
    setError(null);
    const parsed = enderecoSchema.safeParse({
      ...form,
      latitude: coords?.latitude,
      longitude: coords?.longitude,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Dados inválidos");
      return;
    }
    try {
      await criar.mutateAsync(parsed.data);
      setForm(emptyForm);
      setCoords(null);
      setShowForm(false);
    } catch (err) {
      setError(apiErrorMessage(err, "Não foi possível salvar o endereço"));
    }
  }

  function onRemover(id: string) {
    Alert.alert("Remover endereço", "Deseja realmente remover este endereço?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Remover", style: "destructive", onPress: () => remover.mutate(id) },
    ]);
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: true, title: "Meus endereços" }} />
      <FlatList
        data={enderecos ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={
          <View style={{ marginBottom: 16 }}>
            {!showForm && <PrimaryButton label="+ Novo endereço" onPress={() => setShowForm(true)} />}
            {showForm && (
              <Card>
                {error && <ErrorBanner message={error} />}
                {locError && <ErrorBanner message={locError} />}
                <PrimaryButton
                  label={locLoading ? "Localizando..." : "📍 Usar minha localização atual"}
                  variant="secondary"
                  onPress={onUsarLocalizacao}
                  loading={locLoading}
                />
                <View style={{ height: 12 }} />
                <Field label="Nome do endereço (ex: Casa)" value={form.label} onChangeText={(v) => setField("label", v)} />
                <Field label="Logradouro" value={form.logradouro} onChangeText={(v) => setField("logradouro", v)} />
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Field label="Número" value={form.numero} onChangeText={(v) => setField("numero", v)} />
                  </View>
                  <View style={{ flex: 2 }}>
                    <Field label="Complemento" value={form.complemento} onChangeText={(v) => setField("complemento", v)} />
                  </View>
                </View>
                <Field label="Bairro" value={form.bairro} onChangeText={(v) => setField("bairro", v)} />
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={{ flex: 2 }}>
                    <Field label="Cidade" value={form.cidade} onChangeText={(v) => setField("cidade", v)} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field label="UF" value={form.estado} onChangeText={(v) => setField("estado", v.toUpperCase())} maxLength={2} />
                  </View>
                </View>
                <Field label="CEP" value={form.cep} onChangeText={(v) => setField("cep", v)} keyboardType="numeric" />
                <View style={{ flexDirection: "row", gap: 10, marginTop: 8 }}>
                  <View style={{ flex: 1 }}>
                    <PrimaryButton label="Cancelar" variant="secondary" onPress={() => setShowForm(false)} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <PrimaryButton label="Salvar" onPress={onSalvar} loading={criar.isPending} />
                  </View>
                </View>
              </Card>
            )}
          </View>
        }
        ListEmptyComponent={
          !isLoading ? (
            <Card>
              <EmptyState title="Nenhum endereço cadastrado" description="Adicione um endereço para criar pedidos." />
            </Card>
          ) : null
        }
        renderItem={({ item: e }) => (
          <Card style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>{e.label}</Text>
                <Text style={styles.endereco}>
                  {e.logradouro}, {e.numero}
                  {e.complemento ? ` - ${e.complemento}` : ""}
                </Text>
                <Text style={styles.endereco}>
                  {e.bairro}, {e.cidade}/{e.estado} · {e.cep}
                </Text>
              </View>
              <Pressable onPress={() => onRemover(e.id)}>
                <Text style={styles.remover}>Remover</Text>
              </Pressable>
            </View>
          </Card>
        )}
      />
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  keyboardType,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  keyboardType?: "default" | "numeric";
  maxLength?: number;
}) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        maxLength={maxLength}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  label: { fontWeight: "700", fontSize: 14, color: colors.text },
  endereco: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  remover: { color: colors.danger, fontSize: 12, fontWeight: "600" },
  fieldLabel: { fontSize: 12, fontWeight: "600", color: colors.text, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
});

import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import * as Location from "expo-location";
import { OcorrenciaTipo } from "@watergo/contracts";
import { useCriarOcorrencia } from "@/lib/api-hooks";
import { usePhotoCapture } from "@/hooks/usePhotoCapture";
import { apiErrorMessage } from "@/lib/api-client";
import { ErrorBanner, PrimaryButton } from "@/components/ui";
import { colors } from "@/theme/colors";

const TIPOS: { value: OcorrenciaTipo; label: string }[] = [
  { value: OcorrenciaTipo.CLIENTE_AUSENTE, label: "Cliente ausente" },
  { value: OcorrenciaTipo.ENDERECO_INCORRETO, label: "Endereço incorreto" },
  { value: OcorrenciaTipo.SEM_ACESSO, label: "Sem acesso ao local" },
  { value: OcorrenciaTipo.RESERVATORIO_CHEIO, label: "Reservatório cheio" },
  { value: OcorrenciaTipo.PANE_MECANICA, label: "Pane mecânica" },
  { value: OcorrenciaTipo.OUTRO, label: "Outro" },
];

export default function OcorrenciaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const criar = useCriarOcorrencia(id!);
  const { capture } = usePhotoCapture();

  const [tipo, setTipo] = useState<OcorrenciaTipo>(OcorrenciaTipo.CLIENTE_AUSENTE);
  const [descricao, setDescricao] = useState("");
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function onCapturarFoto() {
    const uri = await capture();
    if (uri) setFotoUri(uri);
  }

  async function onEnviar() {
    setError(null);
    setEnviando(true);
    try {
      let coords: { latitude?: number; longitude?: number } = {};
      try {
        const permission = await Location.getForegroundPermissionsAsync();
        if (permission.status === "granted") {
          const position = await Location.getCurrentPositionAsync({});
          coords = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        }
      } catch {
        // localização é opcional
      }

      await criar.mutateAsync({
        tipo,
        descricao: descricao.trim() || undefined,
        fotoUri: fotoUri ?? undefined,
        ...coords,
      });
      router.back();
    } catch (err) {
      setError(apiErrorMessage(err, "Não foi possível registrar a ocorrência"));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Stack.Screen options={{ headerShown: true, title: "Reportar ocorrência" }} />

      {error && <ErrorBanner message={error} />}

      <Text style={styles.label}>Tipo de ocorrência</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        {TIPOS.map((t) => (
          <Pressable
            key={t.value}
            onPress={() => setTipo(t.value)}
            style={[styles.chip, tipo === t.value && styles.chipActive]}
          >
            <Text style={[styles.chipText, tipo === t.value && styles.chipTextActive]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Descrição (opcional)</Text>
      <TextInput
        style={styles.textarea}
        value={descricao}
        onChangeText={setDescricao}
        placeholder="Descreva o que aconteceu"
        multiline
        numberOfLines={4}
      />

      <Text style={styles.label}>Foto (opcional)</Text>
      {fotoUri ? (
        <Image source={{ uri: fotoUri }} style={{ width: 120, height: 120, borderRadius: 10, marginBottom: 8 }} />
      ) : null}
      <PrimaryButton label={fotoUri ? "Tirar outra foto" : "Tirar foto"} variant="secondary" onPress={onCapturarFoto} />

      <View style={{ marginTop: 20 }}>
        <PrimaryButton label="Enviar ocorrência" onPress={onEnviar} loading={enviando} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  label: { fontSize: 13, fontWeight: "600", color: colors.text, marginBottom: 6, marginTop: 8 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.text },
  chipTextActive: { color: "#fff", fontWeight: "700" },
  textarea: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    backgroundColor: colors.surface,
    minHeight: 90,
    textAlignVertical: "top",
  },
});

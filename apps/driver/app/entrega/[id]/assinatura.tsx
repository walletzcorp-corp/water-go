import { useRef, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import SignatureScreen, { SignatureViewRef } from "react-native-signature-canvas";
import * as Location from "expo-location";
import { useEnviarAssinatura } from "@/lib/api-hooks";
import { apiErrorMessage } from "@/lib/api-client";
import { ErrorBanner, PrimaryButton } from "@/components/ui";
import { colors } from "@/theme/colors";

export default function AssinaturaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const enviarAssinatura = useEnviarAssinatura(id!);
  const signatureRef = useRef<SignatureViewRef>(null);
  const [clienteNome, setClienteNome] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function onAssinaturaCapturada(imagemBase64: string) {
    if (!clienteNome.trim()) {
      setError("Informe o nome do cliente antes de salvar a assinatura");
      return;
    }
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
        // localização é opcional na assinatura
      }

      await enviarAssinatura.mutateAsync({
        clienteNome: clienteNome.trim(),
        imagemBase64,
        ...coords,
      });
      router.back();
    } catch (err) {
      setError(apiErrorMessage(err, "Não foi possível salvar a assinatura"));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: true, title: "Assinatura do cliente" }} />

      <Text style={styles.label}>Nome completo do cliente</Text>
      <TextInput
        style={styles.input}
        value={clienteNome}
        onChangeText={setClienteNome}
        placeholder="Nome de quem está assinando"
      />

      {error && <ErrorBanner message={error} />}

      <Text style={styles.label}>Assine no campo abaixo</Text>
      <View style={styles.signatureBox}>
        <SignatureScreen
          ref={signatureRef}
          onOK={onAssinaturaCapturada}
          webStyle=".m-signature-pad--footer { display: none; margin: 0; }"
          descriptionText=""
        />
      </View>

      <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
        <View style={{ flex: 1 }}>
          <PrimaryButton label="Limpar" variant="secondary" onPress={() => signatureRef.current?.clearSignature()} />
        </View>
        <View style={{ flex: 1 }}>
          <PrimaryButton
            label="Salvar assinatura"
            loading={enviando}
            onPress={() => signatureRef.current?.readSignature()}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16 },
  label: { fontSize: 13, fontWeight: "600", color: colors.text, marginBottom: 6, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: colors.surface,
    marginBottom: 8,
  },
  signatureBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: colors.surface,
  },
});

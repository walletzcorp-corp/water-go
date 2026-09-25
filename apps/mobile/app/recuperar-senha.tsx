import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { Stack } from "expo-router";
import { apiClient, apiErrorMessage } from "@/lib/api-client";
import { PrimaryButton, ErrorBanner, SuccessBanner, colors } from "@watergo/mobile-ui";

export default function RecuperarSenhaScreen() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError(null);
    if (!email) {
      setError("Informe seu e-mail");
      return;
    }
    setLoading(true);
    try {
      await apiClient.post("/auth/forgot-password", { email: email.trim() });
      setEnviado(true);
    } catch (err) {
      setError(apiErrorMessage(err, "Não foi possível processar sua solicitação"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ headerShown: true, title: "Recuperar senha" }} />
      <View style={styles.card}>
        <Text style={styles.title}>Esqueceu sua senha?</Text>
        <Text style={styles.subtitle}>
          Informe o e-mail da sua conta. Se ele existir, enviaremos instruções de redefinição.
        </Text>

        {error && <ErrorBanner message={error} />}
        {enviado && (
          <SuccessBanner message="Se o e-mail existir em nossa base, você receberá instruções em instantes." />
        )}

        {!enviado && (
          <>
            <Text style={styles.label}>E-mail</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="voce@email.com"
            />
            <View style={{ marginTop: 16 }}>
              <PrimaryButton label={loading ? "Enviando..." : "Enviar instruções"} onPress={onSubmit} loading={loading} />
            </View>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", padding: 20 },
  card: { width: "100%", maxWidth: 400, backgroundColor: colors.surface, borderRadius: 16, padding: 24 },
  title: { fontSize: 20, fontWeight: "800", color: colors.text, textAlign: "center" },
  subtitle: { fontSize: 13, color: colors.textMuted, textAlign: "center", marginTop: 8, marginBottom: 20 },
  label: { fontSize: 13, fontWeight: "600", color: colors.text, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
});

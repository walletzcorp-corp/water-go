import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { Link, router } from "expo-router";
import { useAuth } from "@/lib/auth-context";
import { apiErrorMessage } from "@/lib/api-client";
import { PrimaryButton, ErrorBanner, colors } from "@watergo/mobile-ui";

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError(null);
    if (!email || !senha) {
      setError("Informe e-mail e senha");
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), senha);
      router.replace("/(tabs)/home");
    } catch (err) {
      setError(apiErrorMessage(err, "E-mail ou senha inválidos"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={styles.card}>
        <Text style={styles.logo}>WaterGo</Text>
        <Text style={styles.subtitle}>Água na sua porta, sem complicação</Text>

        {error && <ErrorBanner message={error} />}

        <Text style={styles.label}>E-mail</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="voce@email.com"
        />

        <Text style={styles.label}>Senha</Text>
        <TextInput style={styles.input} value={senha} onChangeText={setSenha} secureTextEntry placeholder="••••••••" />

        <View style={{ alignItems: "flex-end", marginTop: 8 }}>
          <Link href="/recuperar-senha" style={styles.link}>
            Esqueci minha senha
          </Link>
        </View>

        <View style={{ marginTop: 16 }}>
          <PrimaryButton label={loading ? "Entrando..." : "Entrar"} onPress={onSubmit} loading={loading} />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Ainda não tem conta?</Text>
          <Link href="/registrar" style={styles.link}>
            Criar conta
          </Link>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", padding: 20 },
  card: { width: "100%", maxWidth: 400, backgroundColor: colors.surface, borderRadius: 16, padding: 24 },
  logo: { fontSize: 28, fontWeight: "800", color: colors.primary, textAlign: "center" },
  subtitle: { fontSize: 14, color: colors.textMuted, textAlign: "center", marginBottom: 24 },
  label: { fontSize: 13, fontWeight: "600", color: colors.text, marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  link: { color: colors.primary, fontWeight: "600", fontSize: 13 },
  footer: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 20 },
  footerText: { color: colors.textMuted, fontSize: 13 },
});

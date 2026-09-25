import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router, Stack } from "expo-router";
import { useAuth } from "@/lib/auth-context";
import { apiErrorMessage } from "@/lib/api-client";
import { PrimaryButton, ErrorBanner, colors } from "@watergo/mobile-ui";

export default function RegistrarScreen() {
  const { register } = useAuth();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [senha, setSenha] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError(null);
    if (!nome || nome.trim().length < 3) {
      setError("Nome deve ter ao menos 3 caracteres");
      return;
    }
    if (!email) {
      setError("Informe um e-mail válido");
      return;
    }
    if (!telefone || telefone.trim().length < 8) {
      setError("Telefone inválido");
      return;
    }
    if (!senha || senha.length < 6) {
      setError("Senha deve ter ao menos 6 caracteres");
      return;
    }
    setLoading(true);
    try {
      await register({ nome: nome.trim(), email: email.trim(), telefone: telefone.trim(), senha });
      router.replace("/(tabs)/home");
    } catch (err) {
      setError(apiErrorMessage(err, "Não foi possível criar sua conta"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ headerShown: true, title: "Criar conta" }} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}>
        <View style={styles.card}>
          <Text style={styles.logo}>WaterGo</Text>
          <Text style={styles.subtitle}>Crie sua conta de cliente</Text>

          {error && <ErrorBanner message={error} />}

          <Text style={styles.label}>Nome completo</Text>
          <TextInput style={styles.input} value={nome} onChangeText={setNome} placeholder="Seu nome" />

          <Text style={styles.label}>E-mail</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="voce@email.com"
          />

          <Text style={styles.label}>Telefone</Text>
          <TextInput
            style={styles.input}
            value={telefone}
            onChangeText={setTelefone}
            keyboardType="phone-pad"
            placeholder="(11) 99999-0000"
          />

          <Text style={styles.label}>Senha</Text>
          <TextInput
            style={styles.input}
            value={senha}
            onChangeText={setSenha}
            secureTextEntry
            placeholder="Mínimo 6 caracteres"
          />

          <View style={{ marginTop: 16 }}>
            <PrimaryButton label={loading ? "Criando..." : "Criar conta"} onPress={onSubmit} loading={loading} />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20 },
  card: { width: "100%", backgroundColor: colors.surface, borderRadius: 16, padding: 24 },
  logo: { fontSize: 24, fontWeight: "800", color: colors.primary, textAlign: "center" },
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
});

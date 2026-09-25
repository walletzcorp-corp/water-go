import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Card, ErrorBanner, PrimaryButton, SectionTitle, colors } from "@watergo/mobile-ui";
import { useAuth } from "@/lib/auth-context";
import { apiErrorMessage } from "@/lib/api-client";

export default function PerfilScreen() {
  const { user, logout } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  function confirmLogout() {
    Alert.alert("Sair da conta", "Deseja realmente sair?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Sair", style: "destructive", onPress: onLogout },
    ]);
  }

  async function onLogout() {
    setError(null);
    setLoggingOut(true);
    try {
      await logout();
      router.replace("/login");
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16 }}>
      {error && <ErrorBanner message={error} />}

      <Card>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(user?.nome ?? "?").charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.nome}>{user?.nome}</Text>
        <Text style={styles.email}>{user?.email}</Text>
      </Card>

      <SectionTitle>Conta</SectionTitle>
      <Card style={{ gap: 0 }}>
        <MenuItem label="Meus endereços" onPress={() => router.push("/perfil/enderecos")} />
      </Card>

      <SectionTitle>Segurança</SectionTitle>
      <Card>
        <PrimaryButton
          label={loggingOut ? "Saindo..." : "Sair da conta"}
          variant="danger"
          onPress={confirmLogout}
          loading={loggingOut}
        />
      </Card>
    </ScrollView>
  );
}

function MenuItem({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.menuItem} onPress={onPress}>
      <Text style={styles.menuLabel}>{label}</Text>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 12,
  },
  avatarText: { fontSize: 22, fontWeight: "800", color: colors.primary },
  nome: { fontSize: 16, fontWeight: "700", color: colors.text, textAlign: "center" },
  email: { fontSize: 13, color: colors.textMuted, textAlign: "center", marginTop: 2 },
  menuItem: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10 },
  menuLabel: { fontSize: 14, color: colors.text, fontWeight: "600" },
  chevron: { fontSize: 18, color: colors.textMuted },
});

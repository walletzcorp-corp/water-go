import { Text, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth-context";
import { Card, PrimaryButton, Screen, SectionTitle } from "@/components/ui";
import { colors } from "@/theme/colors";

export default function PerfilScreen() {
  const { user, logout } = useAuth();

  async function onLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <Screen>
      <SectionTitle>Meu perfil</SectionTitle>
      <Card>
        <Field label="Nome" value={user?.nome ?? "-"} />
        <Field label="E-mail" value={user?.email ?? "-"} />
        <Field label="Perfil" value={user?.role ?? "-"} />
        <Field label="Status da conta" value={user?.status ?? "-"} />
      </Card>
      <PrimaryButton label="Sair" onPress={onLogout} variant="danger" />
    </Screen>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ fontSize: 12, color: colors.textMuted }}>{label}</Text>
      <Text style={{ fontSize: 15, fontWeight: "600", color: colors.text }}>{value}</Text>
    </View>
  );
}

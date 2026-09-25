import { ActivityIndicator, View } from "react-native";
import { Redirect } from "expo-router";
import { colors } from "@watergo/mobile-ui";
import { useAuth } from "@/lib/auth-context";

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return <Redirect href={user ? "/(tabs)/home" : "/login"} />;
}

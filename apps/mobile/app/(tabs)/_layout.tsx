import { Redirect, Tabs } from "expo-router";
import { Text, View } from "react-native";
import { colors } from "@watergo/mobile-ui";
import { useAuth } from "@/lib/auth-context";
import { useNotificacoes } from "@/lib/api-hooks";

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text style={{ fontSize: 11, fontWeight: focused ? "800" : "500", color: focused ? colors.primary : colors.textMuted }}>
      {label}
    </Text>
  );
}

function NotificacoesIcon({ focused }: { focused: boolean }) {
  const { data } = useNotificacoes();
  const naoLidas = Array.isArray(data) ? data.filter((n: any) => !n.lida).length : 0;
  return (
    <View>
      <TabIcon label="🔔" focused={focused} />
      {naoLidas > 0 && (
        <View
          style={{
            position: "absolute",
            top: -2,
            right: -6,
            backgroundColor: colors.danger,
            borderRadius: 8,
            minWidth: 16,
            height: 16,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 3,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 9, fontWeight: "800" }}>{naoLidas > 9 ? "9+" : naoLidas}</Text>
        </View>
      )}
    </View>
  );
}

export default function TabsLayout() {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: "#fff",
        tabBarActiveTintColor: colors.primary,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Início",
          headerTitle: "WaterGo",
          tabBarIcon: ({ focused }) => <TabIcon label="🏠" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="pedidos"
        options={{
          title: "Pedidos",
          tabBarIcon: ({ focused }) => <TabIcon label="💧" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="notificacoes"
        options={{
          title: "Avisos",
          tabBarIcon: ({ focused }) => <NotificacoesIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: "Perfil",
          tabBarIcon: ({ focused }) => <TabIcon label="👤" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

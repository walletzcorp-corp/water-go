import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { apiClient } from "./api-client";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/**
 * Registra o token push do Expo no backend, se disponível. Sem projeto
 * configurado (EAS) ou fora de um device físico, o Expo não emite token —
 * o app segue funcionando normalmente com notificações internas (via
 * GET /notificacoes), nunca finge que o push foi habilitado.
 */
export async function registerForPushNotifications(): Promise<void> {
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") {
      return;
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    const tokenResponse = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    await apiClient.patch("/users/me/device-token", { deviceToken: tokenResponse.data });
  } catch {
    // Ambiente sem suporte a push (ex.: Expo Go sem projeto EAS, emulador
    // sem Google Play Services): segue com notificações internas apenas.
  }
}

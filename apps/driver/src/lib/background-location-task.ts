import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { TRACKING_INTERVAL_MOVING_MS, TRACKING_INTERVAL_IDLE_MS } from "@watergo/config";
import { apiClient } from "./api-client";

export const BACKGROUND_LOCATION_TASK = "watergo-background-location";

const ACTIVE_ENTREGA_KEY = "watergo_tracking_active_entrega";

/**
 * A task precisa ser definida no escopo do módulo (fora de qualquer
 * componente React), conforme exigido pelo expo-task-manager — ela pode
 * ser invocada pelo SO mesmo com o app minimizado ou com outro app de
 * navegação (Waze/Google Maps) em primeiro plano.
 */
TaskManager.defineTask(BACKGROUND_LOCATION_TASK, async ({ data, error }) => {
  if (error) return;
  const { locations } = (data as { locations: Location.LocationObject[] }) ?? { locations: [] };
  const entregaId = await AsyncStorage.getItem(ACTIVE_ENTREGA_KEY);
  if (!entregaId || !locations?.length) return;

  const ultima = locations[locations.length - 1];
  const { coords, timestamp } = ultima;
  if (coords.latitude < -90 || coords.latitude > 90) return;
  if (coords.longitude < -180 || coords.longitude > 180) return;

  try {
    await apiClient.post("/tracking/location", {
      entregaId,
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: coords.accuracy ?? undefined,
      altitude: coords.altitude ?? undefined,
      speed: coords.speed ?? undefined,
      heading: coords.heading ?? undefined,
      timestamp: new Date(timestamp).toISOString(),
    });
  } catch {
    // Sem conexão em segundo plano: o próximo ponto em foreground (ou a
    // próxima atualização em background) tenta novamente. A fila local
    // detalhada (useLocationTracking) cobre o caso em primeiro plano;
    // em background priorizamos simplicidade e robustez do serviço do SO.
  }
});

export async function iniciarBackgroundTracking(entregaId: string): Promise<boolean> {
  const foreground = await Location.getForegroundPermissionsAsync();
  if (foreground.status !== "granted") return false;

  const background = await Location.requestBackgroundPermissionsAsync();
  if (background.status !== "granted") return false;

  await AsyncStorage.setItem(ACTIVE_ENTREGA_KEY, entregaId);

  const jaAtivo = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK).catch(() => false);
  if (jaAtivo) return true;

  await Location.startLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, {
    accuracy: Location.Accuracy.High,
    timeInterval: TRACKING_INTERVAL_MOVING_MS,
    distanceInterval: 15,
    deferredUpdatesInterval: TRACKING_INTERVAL_IDLE_MS,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: "WaterGo Driver — entrega em andamento",
      notificationBody: "Sua localização está sendo compartilhada com o cliente durante o deslocamento.",
    },
    activityType: Location.ActivityType.AutomotiveNavigation,
  });
  return true;
}

export async function pararBackgroundTracking(): Promise<void> {
  await AsyncStorage.removeItem(ACTIVE_ENTREGA_KEY);
  const ativo = await Location.hasStartedLocationUpdatesAsync(BACKGROUND_LOCATION_TASK).catch(() => false);
  if (ativo) {
    await Location.stopLocationUpdatesAsync(BACKGROUND_LOCATION_TASK);
  }
}

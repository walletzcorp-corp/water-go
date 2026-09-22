import { useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import { GPS_MIN_INTERVAL_MS } from "@watergo/config";
import { apiClient } from "@/lib/api-client";

export type LocationPermissionState = "granted" | "denied" | "undetermined";

/**
 * Envia a localização do motorista ao backend somente enquanto `active`
 * for verdadeiro (entrega em EM_DESLOCAMENTO), com throttling para evitar
 * atualizações excessivas — tanto no watcher nativo (distanceInterval/
 * timeInterval) quanto numa checagem adicional client-side.
 */
export function useLocationTracking(entregaId: string | undefined, active: boolean) {
  const [permission, setPermission] = useState<LocationPermissionState>("undetermined");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const lastSentRef = useRef<number>(0);

  useEffect(() => {
    let cancelled = false;

    async function start() {
      if (!active || !entregaId) return;

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;

      if (status !== "granted") {
        setPermission("denied");
        setErrorMsg("Permissão de localização negada. Ative-a para iniciar o rastreamento.");
        return;
      }
      setPermission("granted");
      setErrorMsg(null);

      subscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: GPS_MIN_INTERVAL_MS,
          distanceInterval: 20,
        },
        (position) => {
          const now = Date.now();
          if (now - lastSentRef.current < GPS_MIN_INTERVAL_MS) return;
          lastSentRef.current = now;

          apiClient
            .post(`/entregas/${entregaId}/rastreamento`, {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              velocidade: position.coords.speed ?? undefined,
              timestamp: new Date(position.timestamp).toISOString(),
            })
            .catch(() => {
              // falha de rede não deve interromper o rastreamento local
            });
        },
      );
    }

    start();

    return () => {
      cancelled = true;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
    };
  }, [entregaId, active]);

  return { permission, errorMsg };
}

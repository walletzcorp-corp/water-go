import { useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import {
  TRACKING_INTERVAL_MOVING_MS,
  TRACKING_INTERVAL_IDLE_MS,
  TRACKING_MOVING_SPEED_THRESHOLD_MS,
  TRACKING_OFFLINE_QUEUE_MAX,
} from "@watergo/config";
import { apiClient } from "@/lib/api-client";
import { iniciarBackgroundTracking, pararBackgroundTracking } from "@/lib/background-location-task";

export type LocationPermissionState = "granted" | "denied" | "undetermined";
export type SyncState = "online" | "queued" | "offline";

interface QueuedPoint {
  entregaId: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  timestamp: string;
}

function isValido(coords: Location.LocationObjectCoords, timestampMs: number): boolean {
  if (coords.latitude < -90 || coords.latitude > 90) return false;
  if (coords.longitude < -180 || coords.longitude > 180) return false;
  if (coords.accuracy != null && coords.accuracy < 0) return false;
  if (coords.speed != null && coords.speed < 0) return false;
  // descarta timestamp futuro (relógio do device incoerente) ou absurdamente antigo
  const agora = Date.now();
  if (timestampMs > agora + 60_000 || timestampMs < agora - 24 * 60 * 60 * 1000) return false;
  return true;
}

/**
 * Envia a localização do motorista ao backend somente enquanto `active`
 * for verdadeiro (entrega em EM_DESLOCAMENTO). Frequência adaptativa
 * (mais frequente em movimento, mais espaçada parado); descarta pontos
 * com coordenadas/timestamp evidentemente inválidos; enfileira localmente
 * (limitado) quando o envio falha por rede e tenta reenviar no próximo
 * ponto — nunca perde silenciosamente uma leitura de GPS válida.
 */
export function useLocationTracking(entregaId: string | undefined, active: boolean) {
  const [permission, setPermission] = useState<LocationPermissionState>("undetermined");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<SyncState>("online");
  const [queueSize, setQueueSize] = useState(0);
  const [backgroundAtivo, setBackgroundAtivo] = useState(false);
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const lastSentRef = useRef<number>(0);
  const queueRef = useRef<QueuedPoint[]>([]);

  async function enviar(ponto: QueuedPoint): Promise<boolean> {
    try {
      await apiClient.post("/tracking/location", ponto);
      return true;
    } catch {
      return false;
    }
  }

  async function flushFila() {
    while (queueRef.current.length > 0) {
      const proximo = queueRef.current[0];
      const ok = await enviar(proximo);
      if (!ok) return false;
      queueRef.current = queueRef.current.slice(1);
      setQueueSize(queueRef.current.length);
    }
    return true;
  }

  async function processarPonto(ponto: QueuedPoint) {
    // tenta esvaziar a fila pendente primeiro, para preservar a ordem
    const filaOk = await flushFila();
    const ok = filaOk && (await enviar(ponto));

    if (ok) {
      setSyncState("online");
      return;
    }

    setSyncState(queueRef.current.length + 1 >= TRACKING_OFFLINE_QUEUE_MAX ? "offline" : "queued");
    queueRef.current = [...queueRef.current, ponto].slice(-TRACKING_OFFLINE_QUEUE_MAX);
    setQueueSize(queueRef.current.length);
  }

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

      // Mantém o rastreamento ativo mesmo com o app minimizado, o Waze/
      // Google Maps em primeiro plano ou a tela bloqueada (quando o SO
      // permite) — via expo-location + expo-task-manager, independente
      // deste watcher em foreground (que cuida da UI e da fila local).
      const bgOk = await iniciarBackgroundTracking(entregaId);
      if (cancelled) return;
      setBackgroundAtivo(bgOk);
      if (!bgOk) {
        setErrorMsg(
          "Permissão de localização em segundo plano não concedida: o rastreamento para se o app for minimizado.",
        );
      }

      subscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: TRACKING_INTERVAL_MOVING_MS,
          distanceInterval: 15,
        },
        (position) => {
          const { coords, timestamp } = position;
          if (!isValido(coords, timestamp)) return;

          const emMovimento = (coords.speed ?? 0) >= TRACKING_MOVING_SPEED_THRESHOLD_MS;
          const intervaloMinimo = emMovimento ? TRACKING_INTERVAL_MOVING_MS : TRACKING_INTERVAL_IDLE_MS;
          const agora = Date.now();
          if (agora - lastSentRef.current < intervaloMinimo) return;
          lastSentRef.current = agora;

          processarPonto({
            entregaId: entregaId!,
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracy: coords.accuracy ?? undefined,
            altitude: coords.altitude ?? undefined,
            speed: coords.speed ?? undefined,
            heading: coords.heading ?? undefined,
            timestamp: new Date(timestamp).toISOString(),
          });
        },
      );
    }

    start();

    return () => {
      cancelled = true;
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      pararBackgroundTracking().catch(() => {
        // melhor esforço: se falhar, a próxima chamada de iniciar reescreve o estado
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entregaId, active]);

  return { permission, errorMsg, syncState, queueSize, backgroundAtivo };
}

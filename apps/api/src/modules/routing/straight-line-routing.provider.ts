import { Injectable } from "@nestjs/common";
import { LatLng, RouteEstimate, RoutingProvider } from "./routing-provider.interface";

const VELOCIDADE_MEDIA_URBANA_MS = 8.3; // ~30 km/h, aproximação para ETA sem roteamento real

function distanciaMetros(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

/**
 * Fallback sempre disponível: distância em linha reta + ETA aproximado por
 * uma velocidade média urbana constante. Nunca inventa uma rota real —
 * `routed: false` deixa explícito ao consumidor que este não é um trajeto
 * real de ruas, apenas uma estimativa grosseira quando nenhum provedor de
 * roteamento está configurado.
 */
@Injectable()
export class StraightLineRoutingProvider implements RoutingProvider {
  async estimate(from: LatLng, to: LatLng): Promise<RouteEstimate> {
    const distanceMeters = distanciaMetros(from, to);
    return {
      distanceMeters,
      durationSeconds: distanceMeters / VELOCIDADE_MEDIA_URBANA_MS,
      routed: false,
    };
  }
}

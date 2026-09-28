export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteEstimate {
  distanceMeters: number;
  durationSeconds: number;
  /** true quando veio de um serviço real de roteamento (não linha reta) */
  routed: boolean;
}

/**
 * Abstração de roteamento. O domínio nunca depende de um fornecedor
 * específico (OSRM, Google Routes, HERE, Mapbox, Valhalla, ORS...) — apenas
 * desta interface. A implementação é escolhida via ROUTING_PROVIDER.
 */
export const ROUTING_PROVIDER = "ROUTING_PROVIDER";

export interface RoutingProvider {
  estimate(from: LatLng, to: LatLng): Promise<RouteEstimate>;
}

import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AppConfig } from "../../config/configuration";
import { LatLng, RouteEstimate, RoutingProvider } from "./routing-provider.interface";
import { StraightLineRoutingProvider } from "./straight-line-routing.provider";

interface OsrmRouteResponse {
  code: string;
  routes?: Array<{ distance: number; duration: number }>;
}

/**
 * Implementação real via OSRM (http://project-osrm.org), configurável por
 * ROUTING_BASE_URL. Sem essa variável configurada (ex.: sem instância local
 * disponível, que exige processamento pesado do mapa), cai para o fallback
 * de linha reta — nunca inventa uma rota nem trava o tracking em tempo real,
 * que não depende deste provider.
 */
@Injectable()
export class OsrmRoutingProvider implements RoutingProvider {
  private readonly logger = new Logger(OsrmRoutingProvider.name);

  constructor(
    private readonly configService: ConfigService<AppConfig, true>,
    private readonly fallback: StraightLineRoutingProvider,
  ) {}

  async estimate(from: LatLng, to: LatLng): Promise<RouteEstimate> {
    const baseUrl = this.configService.get("routing", { infer: true }).baseUrl;
    if (!baseUrl) {
      return this.fallback.estimate(from, to);
    }

    try {
      const url = `${baseUrl}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`OSRM respondeu ${response.status}`);
      }
      const data = (await response.json()) as OsrmRouteResponse;
      const route = data.routes?.[0];
      if (data.code !== "Ok" || !route) {
        throw new Error(`OSRM sem rota (code=${data.code})`);
      }

      return { distanceMeters: route.distance, durationSeconds: route.duration, routed: true };
    } catch (err) {
      this.logger.warn(`OSRM indisponível, usando fallback de linha reta: ${(err as Error).message}`);
      return this.fallback.estimate(from, to);
    }
  }
}

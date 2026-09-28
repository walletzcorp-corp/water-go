import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { AppConfig } from "../../config/configuration";
import { ROUTING_PROVIDER } from "./routing-provider.interface";
import { StraightLineRoutingProvider } from "./straight-line-routing.provider";
import { OsrmRoutingProvider } from "./osrm-routing.provider";

@Module({
  imports: [ConfigModule],
  providers: [
    StraightLineRoutingProvider,
    OsrmRoutingProvider,
    {
      provide: ROUTING_PROVIDER,
      inject: [ConfigService, StraightLineRoutingProvider, OsrmRoutingProvider],
      useFactory: (
        configService: ConfigService<AppConfig, true>,
        straightLine: StraightLineRoutingProvider,
        osrm: OsrmRoutingProvider,
      ) => {
        const provider = configService.get("routing", { infer: true }).provider;
        return provider === "osrm" ? osrm : straightLine;
      },
    },
  ],
  exports: [ROUTING_PROVIDER],
})
export class RoutingModule {}

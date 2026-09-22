import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { InjectConnection } from "@nestjs/mongoose";
import { Connection } from "mongoose";
import { Public } from "../../common/decorators/public.decorator";

@ApiTags("health")
@Controller("health")
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Public()
  @Get()
  async check() {
    const mongoState = this.connection.readyState === 1 ? "up" : "down";
    return {
      status: mongoState === "up" ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      services: { mongo: mongoState },
    };
  }
}

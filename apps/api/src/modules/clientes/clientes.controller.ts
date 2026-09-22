import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtPayload, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { ClientesService } from "./clientes.service";

@ApiTags("clientes")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("clientes")
export class ClientesController {
  constructor(private readonly clientesService: ClientesService) {}

  @Get()
  @Roles(Role.ADMIN)
  list() {
    return this.clientesService.list();
  }

  @Get("me")
  @Roles(Role.CLIENTE)
  me(@CurrentUser() user: JwtPayload) {
    return this.clientesService.findByUserId(user.sub);
  }
}

import { Controller, Get, Param, Patch, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtPayload } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { NotificacoesService } from "./notificacoes.service";

@ApiTags("notificacoes")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("notificacoes")
export class NotificacoesController {
  constructor(private readonly notificacoesService: NotificacoesService) {}

  @Get()
  list(@CurrentUser() user: JwtPayload) {
    return this.notificacoesService.listByUsuario(user.sub);
  }

  @Get("nao-lidas/count")
  countNaoLidas(@CurrentUser() user: JwtPayload) {
    return this.notificacoesService.countNaoLidas(user.sub);
  }

  @Patch(":id/lida")
  marcarLida(@Param("id") id: string, @CurrentUser() user: JwtPayload) {
    return this.notificacoesService.marcarLida(id, user.sub);
  }
}

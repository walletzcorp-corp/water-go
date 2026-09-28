import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtPayload, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RastreamentoService } from "./rastreamento.service";
import { RegistrarPontoDto } from "./dto/registrar-ponto.dto";
import { MotoristasService } from "../motoristas/motoristas.service";

@ApiTags("rastreamento")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("entregas/:entregaId/rastreamento")
export class RastreamentoController {
  constructor(
    private readonly rastreamentoService: RastreamentoService,
    private readonly motoristasService: MotoristasService,
  ) {}

  @Post()
  @Roles(Role.MOTORISTA)
  async registrar(
    @Param("entregaId") entregaId: string,
    @Body() dto: RegistrarPontoDto,
    @CurrentUser() actor: JwtPayload,
  ) {
    const motorista = await this.motoristasService.findByUserId(actor.sub);
    return this.rastreamentoService.registrar(entregaId, motorista._id.toString(), dto);
  }

  @Get()
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.MOTORISTA, Role.ADMIN)
  async list(@Param("entregaId") entregaId: string, @CurrentUser() actor: JwtPayload) {
    await this.rastreamentoService.assertLeituraAutorizada(entregaId, actor);
    return this.rastreamentoService.listByEntrega(entregaId);
  }

  @Get("ultima")
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.MOTORISTA, Role.ADMIN)
  async ultima(@Param("entregaId") entregaId: string, @CurrentUser() actor: JwtPayload) {
    await this.rastreamentoService.assertLeituraAutorizada(entregaId, actor);
    return this.rastreamentoService.ultimaPosicao(entregaId);
  }
}

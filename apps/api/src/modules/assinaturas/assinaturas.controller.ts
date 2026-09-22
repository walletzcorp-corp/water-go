import { Body, Controller, Get, Param, Post, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Request } from "express";
import { JwtPayload, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AssinaturasService } from "./assinaturas.service";
import { CreateAssinaturaDto } from "./dto/create-assinatura.dto";
import { MotoristasService } from "../motoristas/motoristas.service";

@ApiTags("assinaturas")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("entregas/:entregaId/assinatura")
export class AssinaturasController {
  constructor(
    private readonly assinaturasService: AssinaturasService,
    private readonly motoristasService: MotoristasService,
  ) {}

  @Post()
  @Roles(Role.MOTORISTA)
  async create(
    @Param("entregaId") entregaId: string,
    @Body() dto: CreateAssinaturaDto,
    @CurrentUser() actor: JwtPayload,
    @Req() req: Request,
  ) {
    const motorista = await this.motoristasService.findByUserId(actor.sub);
    await this.assinaturasService.assertPertenceAoMotorista(entregaId, motorista._id.toString());
    return this.assinaturasService.create(entregaId, dto, req.ip);
  }

  @Get()
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.MOTORISTA, Role.ADMIN)
  get(@Param("entregaId") entregaId: string) {
    return this.assinaturasService.findByEntrega(entregaId);
  }
}

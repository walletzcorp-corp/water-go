import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtPayload, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { CaminhoesService } from "./caminhoes.service";
import { CreateCaminhaoDto } from "./dto/create-caminhao.dto";
import { AssignMotoristaDto, UpdateCaminhaoStatusDto } from "./dto/update-caminhao-status.dto";
import { AuditService } from "../audit/audit.service";

@ApiTags("caminhoes")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("caminhoes")
export class CaminhoesController {
  constructor(
    private readonly caminhoesService: CaminhoesService,
    private readonly auditService: AuditService,
  ) {}

  @Post()
  @Roles(Role.FORNECEDOR)
  async create(@Body() dto: CreateCaminhaoDto, @CurrentUser() actor: JwtPayload) {
    const caminhao = await this.caminhoesService.create(actor.fornecedorId as string, dto);
    await this.auditService.record({
      usuarioId: actor.sub,
      acao: "caminhao.criar",
      entidade: "Caminhao",
      entidadeId: caminhao._id.toString(),
    });
    return caminhao;
  }

  @Get()
  @Roles(Role.FORNECEDOR, Role.ADMIN)
  list(@CurrentUser() actor: JwtPayload) {
    if (actor.role === Role.ADMIN) {
      return this.caminhoesService.list();
    }
    return this.caminhoesService.listByEmpresa(actor.fornecedorId as string);
  }

  @Patch(":id/status")
  @Roles(Role.FORNECEDOR)
  async setStatus(@Param("id") id: string, @Body() dto: UpdateCaminhaoStatusDto, @CurrentUser() actor: JwtPayload) {
    const caminhao = await this.caminhoesService.findById(id);
    if (caminhao.empresaId !== actor.fornecedorId) {
      throw new ForbiddenException("Caminhão não pertence à sua empresa");
    }
    return this.caminhoesService.setStatus(id, dto.status);
  }

  @Patch(":id/motorista")
  @Roles(Role.FORNECEDOR)
  async assignMotorista(
    @Param("id") id: string,
    @Body() dto: AssignMotoristaDto,
    @CurrentUser() actor: JwtPayload,
  ) {
    const caminhao = await this.caminhoesService.findById(id);
    if (caminhao.empresaId !== actor.fornecedorId) {
      throw new ForbiddenException("Caminhão não pertence à sua empresa");
    }
    return this.caminhoesService.assignMotorista(id, dto.motoristaId ?? null);
  }
}

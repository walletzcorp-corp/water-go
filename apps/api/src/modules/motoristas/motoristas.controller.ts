import { Body, Controller, ForbiddenException, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtPayload, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { MotoristasService } from "./motoristas.service";
import { CreateMotoristaDto } from "./dto/create-motorista.dto";
import { AuditService } from "../audit/audit.service";

@ApiTags("motoristas")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("motoristas")
export class MotoristasController {
  constructor(
    private readonly motoristasService: MotoristasService,
    private readonly auditService: AuditService,
  ) {}

  @Post()
  @Roles(Role.FORNECEDOR)
  async create(@Body() dto: CreateMotoristaDto, @CurrentUser() actor: JwtPayload) {
    if (!actor.fornecedorId) {
      throw new ForbiddenException("Conta de fornecedor inválida");
    }
    const motorista = await this.motoristasService.create(actor.fornecedorId, dto);
    await this.auditService.record({
      usuarioId: actor.sub,
      acao: "motorista.criar",
      entidade: "Motorista",
      entidadeId: motorista._id.toString(),
    });
    return motorista;
  }

  @Get()
  @Roles(Role.FORNECEDOR, Role.ADMIN)
  list(@CurrentUser() actor: JwtPayload) {
    if (actor.role === Role.ADMIN) {
      return this.motoristasService.list();
    }
    return this.motoristasService.listByEmpresa(actor.fornecedorId as string);
  }

  @Get("me")
  @Roles(Role.MOTORISTA)
  me(@CurrentUser() actor: JwtPayload) {
    return this.motoristasService.findByUserId(actor.sub);
  }

  @Get(":id")
  @Roles(Role.FORNECEDOR, Role.ADMIN)
  async get(@Param("id") id: string, @CurrentUser() actor: JwtPayload) {
    const motorista = await this.motoristasService.findById(id);
    if (actor.role === Role.FORNECEDOR && motorista.empresaId !== actor.fornecedorId) {
      throw new ForbiddenException("Motorista não pertence à sua empresa");
    }
    return motorista;
  }
}

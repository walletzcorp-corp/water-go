import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtPayload, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { FornecedoresService } from "./fornecedores.service";
import { CreateFornecedorDto } from "./dto/create-fornecedor.dto";
import { AuditService } from "../audit/audit.service";

@ApiTags("fornecedores")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("fornecedores")
export class FornecedoresController {
  constructor(
    private readonly fornecedoresService: FornecedoresService,
    private readonly auditService: AuditService,
  ) {}

  @Post()
  @Roles(Role.ADMIN)
  async create(@Body() dto: CreateFornecedorDto, @CurrentUser() actor: JwtPayload) {
    const fornecedor = await this.fornecedoresService.create(dto);
    await this.auditService.record({
      usuarioId: actor.sub,
      acao: "fornecedor.criar",
      entidade: "Fornecedor",
      entidadeId: fornecedor._id.toString(),
    });
    return fornecedor;
  }

  @Get()
  @Roles(Role.ADMIN)
  list() {
    return this.fornecedoresService.list();
  }

  @Get("me")
  @Roles(Role.FORNECEDOR)
  me(@CurrentUser() user: JwtPayload) {
    return this.fornecedoresService.findByUserId(user.sub);
  }
}

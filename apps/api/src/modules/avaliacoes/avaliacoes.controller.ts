import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtPayload, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AvaliacoesService } from "./avaliacoes.service";
import { CreateAvaliacaoDto } from "./dto/create-avaliacao.dto";
import { ClientesService } from "../clientes/clientes.service";

@ApiTags("avaliacoes")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class AvaliacoesController {
  constructor(
    private readonly avaliacoesService: AvaliacoesService,
    private readonly clientesService: ClientesService,
  ) {}

  @Post("entregas/:entregaId/avaliacao")
  @Roles(Role.CLIENTE)
  async criar(
    @Param("entregaId") entregaId: string,
    @Body() dto: CreateAvaliacaoDto,
    @CurrentUser() actor: JwtPayload,
  ) {
    const cliente = await this.clientesService.findByUserId(actor.sub);
    return this.avaliacoesService.criar(entregaId, cliente._id.toString(), dto);
  }

  @Get("entregas/:entregaId/avaliacao")
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.ADMIN)
  get(@Param("entregaId") entregaId: string) {
    return this.avaliacoesService.findByEntrega(entregaId);
  }

  @Get("fornecedores/:fornecedorId/avaliacoes")
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.ADMIN)
  listByFornecedor(@Param("fornecedorId") fornecedorId: string) {
    return this.avaliacoesService.listByFornecedor(fornecedorId);
  }
}

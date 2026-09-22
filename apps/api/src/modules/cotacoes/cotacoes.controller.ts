import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtPayload, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { CotacoesService } from "./cotacoes.service";
import { CreateCotacaoDto, UpdateCotacaoDto } from "./dto/cotacao.dto";
import { AuditService } from "../audit/audit.service";
import { ClientesService } from "../clientes/clientes.service";

@ApiTags("cotacoes")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class CotacoesController {
  constructor(
    private readonly cotacoesService: CotacoesService,
    private readonly auditService: AuditService,
    private readonly clientesService: ClientesService,
  ) {}

  @Post("pedidos/:pedidoId/cotacoes")
  @Roles(Role.FORNECEDOR)
  async create(
    @Param("pedidoId") pedidoId: string,
    @Body() dto: CreateCotacaoDto,
    @CurrentUser() actor: JwtPayload,
  ) {
    const cotacao = await this.cotacoesService.create(pedidoId, actor.fornecedorId as string, dto);
    await this.auditService.record({
      usuarioId: actor.sub,
      acao: "cotacao.criar",
      entidade: "Cotacao",
      entidadeId: cotacao._id.toString(),
    });
    return cotacao;
  }

  @Get("pedidos/:pedidoId/cotacoes")
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.ADMIN)
  list(@Param("pedidoId") pedidoId: string) {
    return this.cotacoesService.listByPedido(pedidoId);
  }

  @Get("cotacoes/minhas")
  @Roles(Role.FORNECEDOR)
  listMinhas(@CurrentUser() actor: JwtPayload) {
    return this.cotacoesService.listByFornecedor(actor.fornecedorId as string);
  }

  @Patch("cotacoes/:id")
  @Roles(Role.FORNECEDOR)
  update(@Param("id") id: string, @Body() dto: UpdateCotacaoDto, @CurrentUser() actor: JwtPayload) {
    return this.cotacoesService.update(id, actor.fornecedorId as string, dto);
  }

  @Delete("cotacoes/:id")
  @Roles(Role.FORNECEDOR)
  retirar(@Param("id") id: string, @CurrentUser() actor: JwtPayload) {
    return this.cotacoesService.retirar(id, actor.fornecedorId as string);
  }

  @Post("pedidos/:pedidoId/cotacoes/:cotacaoId/selecionar")
  @Roles(Role.CLIENTE)
  async selecionar(
    @Param("pedidoId") pedidoId: string,
    @Param("cotacaoId") cotacaoId: string,
    @CurrentUser() actor: JwtPayload,
  ) {
    const cliente = await this.clientesService.findByUserId(actor.sub);
    const cotacao = await this.cotacoesService.selecionar(pedidoId, cotacaoId, cliente._id.toString());
    await this.auditService.record({
      usuarioId: actor.sub,
      acao: "cotacao.selecionar",
      entidade: "Cotacao",
      entidadeId: cotacao._id.toString(),
    });
    return cotacao;
  }
}

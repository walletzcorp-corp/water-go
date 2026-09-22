import { Body, Controller, Get, NotFoundException, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtPayload, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { EntregasService } from "./entregas.service";
import { ComprovanteService } from "./comprovante.service";
import { CreateEntregaDto, TransicaoEntregaDto } from "./dto/entrega.dto";
import { AuditService } from "../audit/audit.service";
import { MotoristasService } from "../motoristas/motoristas.service";

@ApiTags("entregas")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class EntregasController {
  constructor(
    private readonly entregasService: EntregasService,
    private readonly comprovanteService: ComprovanteService,
    private readonly auditService: AuditService,
    private readonly motoristasService: MotoristasService,
  ) {}

  @Post("pedidos/:pedidoId/entregas")
  @Roles(Role.FORNECEDOR)
  async create(
    @Param("pedidoId") pedidoId: string,
    @Body() dto: CreateEntregaDto,
    @CurrentUser() actor: JwtPayload,
  ) {
    const entrega = await this.entregasService.create(pedidoId, actor.fornecedorId as string, dto);
    await this.auditService.record({
      usuarioId: actor.sub,
      acao: "entrega.atribuir",
      entidade: "Entrega",
      entidadeId: entrega._id.toString(),
      metadata: { motoristaId: dto.motoristaId, caminhaoId: dto.caminhaoId },
    });
    return entrega;
  }

  @Get("pedidos/:pedidoId/entrega")
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.ADMIN)
  async findByPedido(@Param("pedidoId") pedidoId: string) {
    const entrega = await this.entregasService.findByPedido(pedidoId);
    if (!entrega) {
      throw new NotFoundException("Ainda não há entrega criada para este pedido");
    }
    return entrega;
  }

  @Get("entregas/minhas")
  @Roles(Role.MOTORISTA)
  async listMinhas(@CurrentUser() actor: JwtPayload) {
    const motorista = await this.motoristasService.findByUserId(actor.sub);
    return this.entregasService.listByMotorista(motorista._id.toString());
  }

  @Get("entregas/fornecedor")
  @Roles(Role.FORNECEDOR)
  listFornecedor(@CurrentUser() actor: JwtPayload) {
    return this.entregasService.listByFornecedor(actor.fornecedorId as string);
  }

  @Get("entregas")
  @Roles(Role.ADMIN)
  list() {
    return this.entregasService.list();
  }

  @Get("entregas/:id")
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.MOTORISTA, Role.ADMIN)
  get(@Param("id") id: string) {
    return this.entregasService.findById(id);
  }

  @Get("entregas/:id/endereco")
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.MOTORISTA, Role.ADMIN)
  endereco(@Param("id") id: string) {
    return this.entregasService.findEndereco(id);
  }

  @Get("entregas/:id/comprovante")
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.MOTORISTA, Role.ADMIN)
  comprovante(@Param("id") id: string) {
    return this.comprovanteService.gerar(id);
  }

  @Patch("entregas/:id/status")
  @Roles(Role.MOTORISTA)
  async transicionar(
    @Param("id") id: string,
    @Body() dto: TransicaoEntregaDto,
    @CurrentUser() actor: JwtPayload,
  ) {
    const motorista = await this.motoristasService.findByUserId(actor.sub);
    const entrega = await this.entregasService.transicionar(id, motorista._id.toString(), dto);
    await this.auditService.record({
      usuarioId: actor.sub,
      acao: "entrega.status",
      entidade: "Entrega",
      entidadeId: id,
      metadata: { status: dto.status },
    });
    return entrega;
  }
}

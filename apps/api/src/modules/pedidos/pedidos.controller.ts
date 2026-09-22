import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtPayload, Role, SocketEvent } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { PedidosService } from "./pedidos.service";
import { CreatePedidoDto } from "./dto/create-pedido.dto";
import { ClientesService } from "../clientes/clientes.service";
import { EnderecosService } from "../enderecos/enderecos.service";
import { AuditService } from "../audit/audit.service";
import { RealtimeGateway } from "../../realtime/realtime.gateway";

@ApiTags("pedidos")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("pedidos")
export class PedidosController {
  constructor(
    private readonly pedidosService: PedidosService,
    private readonly clientesService: ClientesService,
    private readonly enderecosService: EnderecosService,
    private readonly auditService: AuditService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  @Post()
  @Roles(Role.CLIENTE)
  async create(@Body() dto: CreatePedidoDto, @CurrentUser() actor: JwtPayload) {
    const cliente = await this.clientesService.findByUserId(actor.sub);
    await this.enderecosService.findOwnedByCliente(dto.enderecoId, cliente._id.toString());

    const pedido = await this.pedidosService.create(cliente._id.toString(), dto);

    await this.auditService.record({
      usuarioId: actor.sub,
      acao: "pedido.criar",
      entidade: "Pedido",
      entidadeId: pedido._id.toString(),
    });

    this.realtimeGateway.emitToRoom("fornecedores", SocketEvent.PEDIDO_CRIADO, {
      id: pedido._id.toString(),
      tipoAgua: pedido.tipoAgua,
      quantidadeLitros: pedido.quantidadeLitros,
      dataEntrega: pedido.dataEntrega,
    });

    return pedido;
  }

  @Get()
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.ADMIN)
  async list(@CurrentUser() actor: JwtPayload) {
    if (actor.role === Role.ADMIN) {
      return this.pedidosService.list();
    }
    if (actor.role === Role.FORNECEDOR) {
      return this.pedidosService.listAbertos();
    }
    const cliente = await this.clientesService.findByUserId(actor.sub);
    return this.pedidosService.listByCliente(cliente._id.toString());
  }

  @Get("meus-atendimentos")
  @Roles(Role.FORNECEDOR)
  listMeusAtendimentos(@CurrentUser() actor: JwtPayload) {
    return this.pedidosService.listByFornecedor(actor.fornecedorId as string);
  }

  @Get(":id")
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.ADMIN)
  get(@Param("id") id: string) {
    return this.pedidosService.findById(id);
  }

  @Post(":id/confirmar")
  @Roles(Role.FORNECEDOR)
  async confirmar(@Param("id") id: string, @CurrentUser() actor: JwtPayload) {
    const pedido = await this.pedidosService.confirmar(id, actor.fornecedorId as string);
    await this.auditService.record({
      usuarioId: actor.sub,
      acao: "pedido.confirmar",
      entidade: "Pedido",
      entidadeId: id,
    });
    return pedido;
  }

  @Post(":id/cancelar")
  @Roles(Role.CLIENTE)
  async cancelar(@Param("id") id: string, @CurrentUser() actor: JwtPayload) {
    const cliente = await this.clientesService.findByUserId(actor.sub);
    const pedido = await this.pedidosService.cancelar(id, cliente._id.toString());
    await this.auditService.record({
      usuarioId: actor.sub,
      acao: "pedido.cancelar",
      entidade: "Pedido",
      entidadeId: id,
    });
    return pedido;
  }
}

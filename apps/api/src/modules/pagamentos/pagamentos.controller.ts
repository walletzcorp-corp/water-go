import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtPayload, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { PagamentosService } from "./pagamentos.service";
import { CreatePagamentoDto } from "./dto/create-pagamento.dto";
import { ClientesService } from "../clientes/clientes.service";

@ApiTags("pagamentos")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("pedidos/:pedidoId/pagamento")
export class PagamentosController {
  constructor(
    private readonly pagamentosService: PagamentosService,
    private readonly clientesService: ClientesService,
  ) {}

  @Post()
  @Roles(Role.CLIENTE)
  async criar(
    @Param("pedidoId") pedidoId: string,
    @Body() dto: CreatePagamentoDto,
    @CurrentUser() actor: JwtPayload,
  ) {
    const cliente = await this.clientesService.findByUserId(actor.sub);
    return this.pagamentosService.criar(pedidoId, cliente._id.toString(), dto);
  }

  @Get()
  @Roles(Role.CLIENTE, Role.ADMIN)
  get(@Param("pedidoId") pedidoId: string) {
    return this.pagamentosService.findByPedido(pedidoId);
  }
}

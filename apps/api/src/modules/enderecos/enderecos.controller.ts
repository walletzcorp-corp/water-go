import { Body, Controller, Delete, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtPayload, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { EnderecosService } from "./enderecos.service";
import { CreateEnderecoDto } from "./dto/endereco.dto";
import { ClientesService } from "../clientes/clientes.service";

@ApiTags("enderecos")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("enderecos")
export class EnderecosController {
  constructor(
    private readonly enderecosService: EnderecosService,
    private readonly clientesService: ClientesService,
  ) {}

  @Post()
  @Roles(Role.CLIENTE)
  async create(@Body() dto: CreateEnderecoDto, @CurrentUser() actor: JwtPayload) {
    const cliente = await this.clientesService.findByUserId(actor.sub);
    return this.enderecosService.create(cliente._id.toString(), dto);
  }

  @Get()
  @Roles(Role.CLIENTE)
  async list(@CurrentUser() actor: JwtPayload) {
    const cliente = await this.clientesService.findByUserId(actor.sub);
    return this.enderecosService.listByCliente(cliente._id.toString());
  }

  @Delete(":id")
  @Roles(Role.CLIENTE)
  async remove(@Param("id") id: string, @CurrentUser() actor: JwtPayload) {
    const cliente = await this.clientesService.findByUserId(actor.sub);
    await this.enderecosService.remove(id, cliente._id.toString());
    return { removed: true };
  }
}

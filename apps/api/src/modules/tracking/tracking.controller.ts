import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { JwtPayload, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { TrackingService } from "./tracking.service";
import { TrackingLocationDto } from "./dto/tracking-location.dto";
import { RastreamentoService } from "../rastreamento/rastreamento.service";
import { Motorista, MotoristaDocument } from "../motoristas/schemas/motorista.schema";
import { Entrega, EntregaDocument } from "../entregas/schemas/entrega.schema";

@ApiTags("tracking")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("tracking")
export class TrackingController {
  constructor(
    private readonly trackingService: TrackingService,
    private readonly rastreamentoService: RastreamentoService,
    @InjectModel(Motorista.name) private readonly motoristaModel: Model<MotoristaDocument>,
    @InjectModel(Entrega.name) private readonly entregaModel: Model<EntregaDocument>,
  ) {}

  @Post("location")
  @Roles(Role.MOTORISTA)
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  async registrarLocalizacao(@Body() dto: TrackingLocationDto, @CurrentUser() actor: JwtPayload) {
    const motorista = await this.resolveMotorista(actor.sub);
    return this.rastreamentoService.registrar(dto.entregaId, motorista._id.toString(), {
      latitude: dto.latitude,
      longitude: dto.longitude,
      velocidade: dto.speed,
      accuracy: dto.accuracy,
      altitude: dto.altitude,
      heading: dto.heading,
      timestamp: dto.timestamp,
    });
  }

  @Post("start")
  @Roles(Role.MOTORISTA)
  @HttpCode(HttpStatus.OK)
  async iniciar(@Body("entregaId") entregaId: string, @CurrentUser() actor: JwtPayload) {
    const entrega = await this.assertPertenceAoMotorista(entregaId, actor.sub);
    await this.trackingService.iniciar(entrega);
    return { started: true };
  }

  @Post("stop")
  @Roles(Role.MOTORISTA)
  @HttpCode(HttpStatus.OK)
  async parar(@Body("entregaId") entregaId: string, @CurrentUser() actor: JwtPayload) {
    const entrega = await this.assertPertenceAoMotorista(entregaId, actor.sub);
    await this.trackingService.parar(entrega);
    return { stopped: true };
  }

  @Get("drivers")
  @Roles(Role.ADMIN, Role.FORNECEDOR)
  listarFrota(@CurrentUser() actor: JwtPayload) {
    return this.trackingService.listarFrotaAtiva({ role: actor.role, fornecedorId: actor.fornecedorId });
  }

  @Get("drivers/:id")
  @Roles(Role.ADMIN, Role.FORNECEDOR)
  obterMotorista(@Param("id") id: string, @CurrentUser() actor: JwtPayload) {
    return this.trackingService.obterMotorista(id, { role: actor.role, fornecedorId: actor.fornecedorId });
  }

  @Get("drivers/:id/eta")
  @Roles(Role.ADMIN, Role.FORNECEDOR, Role.CLIENTE)
  async eta(@Param("id") id: string, @CurrentUser() actor: JwtPayload) {
    const estimate = await this.trackingService.estimarChegada(id, {
      role: actor.role,
      fornecedorId: actor.fornecedorId,
      sub: actor.sub,
    });
    if (!estimate) throw new NotFoundException("Sem estimativa disponível");
    return estimate;
  }

  @Get("deliveries/:id/current")
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.MOTORISTA, Role.ADMIN)
  async current(@Param("id") id: string, @CurrentUser() actor: JwtPayload) {
    await this.rastreamentoService.assertLeituraAutorizada(id, actor);
    return this.rastreamentoService.ultimaPosicao(id);
  }

  @Get("deliveries/:id/history")
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.MOTORISTA, Role.ADMIN)
  async history(@Param("id") id: string, @CurrentUser() actor: JwtPayload) {
    await this.rastreamentoService.assertLeituraAutorizada(id, actor);
    return this.rastreamentoService.listByEntrega(id);
  }

  private async resolveMotorista(userId: string): Promise<MotoristaDocument> {
    const motorista = await this.motoristaModel.findOne({ userId });
    if (!motorista) {
      throw new ForbiddenException("Usuário não é um motorista");
    }
    return motorista;
  }

  private async assertPertenceAoMotorista(entregaId: string, userId: string): Promise<EntregaDocument> {
    const motorista = await this.resolveMotorista(userId);
    const entrega = await this.entregaModel.findById(entregaId);
    if (!entrega) {
      throw new NotFoundException("Entrega não encontrada");
    }
    if (entrega.motoristaId !== motorista._id.toString()) {
      throw new ForbiddenException("Entrega não pertence a este motorista");
    }
    return entrega;
  }
}

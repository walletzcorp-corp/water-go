import { Body, Controller, Get, Param, Post, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiTags } from "@nestjs/swagger";
import { JwtPayload, Role } from "@watergo/contracts";
import { MAX_UPLOAD_SIZE_BYTES } from "@watergo/config";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { OcorrenciasService } from "./ocorrencias.service";
import { CreateOcorrenciaDto } from "./dto/create-ocorrencia.dto";
import { MotoristasService } from "../motoristas/motoristas.service";

@ApiTags("ocorrencias")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("entregas/:entregaId/ocorrencias")
export class OcorrenciasController {
  constructor(
    private readonly ocorrenciasService: OcorrenciasService,
    private readonly motoristasService: MotoristasService,
  ) {}

  @Post()
  @Roles(Role.MOTORISTA)
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX_UPLOAD_SIZE_BYTES } }))
  async create(
    @Param("entregaId") entregaId: string,
    @Body() dto: CreateOcorrenciaDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() actor: JwtPayload,
  ) {
    const motorista = await this.motoristasService.findByUserId(actor.sub);
    await this.ocorrenciasService.assertPertenceAoMotorista(entregaId, motorista._id.toString());
    return this.ocorrenciasService.create(entregaId, dto, file);
  }

  @Get()
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.MOTORISTA, Role.ADMIN)
  list(@Param("entregaId") entregaId: string) {
    return this.ocorrenciasService.listByEntrega(entregaId);
  }
}

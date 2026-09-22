import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiTags } from "@nestjs/swagger";
import { FotoTipo, JwtPayload, Role } from "@watergo/contracts";
import { MAX_UPLOAD_SIZE_BYTES } from "@watergo/config";
import { IsEnum } from "class-validator";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { FotosService } from "./fotos.service";
import { MotoristasService } from "../motoristas/motoristas.service";

class UploadFotoDto {
  @IsEnum(FotoTipo)
  tipo!: FotoTipo;
}

@ApiTags("fotos")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("entregas/:entregaId/fotos")
export class FotosController {
  constructor(
    private readonly fotosService: FotosService,
    private readonly motoristasService: MotoristasService,
  ) {}

  @Post()
  @Roles(Role.MOTORISTA)
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX_UPLOAD_SIZE_BYTES } }))
  async upload(
    @Param("entregaId") entregaId: string,
    @Body() dto: UploadFotoDto,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() actor: JwtPayload,
  ) {
    if (!file) {
      throw new BadRequestException("Nenhum arquivo enviado");
    }
    const motorista = await this.motoristasService.findByUserId(actor.sub);
    await this.fotosService.assertPertenceAoMotorista(entregaId, motorista._id.toString());
    return this.fotosService.upload(entregaId, dto.tipo, file);
  }

  @Get()
  @Roles(Role.CLIENTE, Role.FORNECEDOR, Role.MOTORISTA, Role.ADMIN)
  list(@Param("entregaId") entregaId: string) {
    return this.fotosService.listByEntrega(entregaId);
  }
}

import { Body, Controller, Get, Param, Patch, UseGuards } from "@nestjs/common";
import { IsString, MinLength } from "class-validator";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ContaStatus, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { UsersService } from "./users.service";
import { AuditService } from "../audit/audit.service";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtPayload } from "@watergo/contracts";

class DeviceTokenDto {
  @IsString()
  @MinLength(10)
  deviceToken!: string;
}

@ApiTags("users")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("users")
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  @Roles(Role.ADMIN)
  async list() {
    const users = await this.usersService.list();
    return users.map((u) => ({
      id: u._id.toString(),
      email: u.email,
      nome: u.nome,
      role: u.role,
      status: u.status,
      createdAt: (u as any).createdAt,
    }));
  }

  @Patch("me/device-token")
  async setDeviceToken(@Body() dto: DeviceTokenDto, @CurrentUser() actor: JwtPayload) {
    await this.usersService.setDeviceToken(actor.sub, dto.deviceToken);
    return { updated: true };
  }

  @Patch(":id/ativar")
  @Roles(Role.ADMIN)
  async ativar(@Param("id") id: string, @CurrentUser() actor: JwtPayload) {
    const user = await this.usersService.setStatus(id, ContaStatus.ATIVA);
    await this.auditService.record({
      usuarioId: actor.sub,
      acao: "user.ativar",
      entidade: "User",
      entidadeId: id,
    });
    return { id: user._id.toString(), status: user.status };
  }

  @Patch(":id/desativar")
  @Roles(Role.ADMIN)
  async desativar(@Param("id") id: string, @CurrentUser() actor: JwtPayload) {
    const user = await this.usersService.setStatus(id, ContaStatus.INATIVA);
    await this.auditService.record({
      usuarioId: actor.sub,
      acao: "user.desativar",
      entidade: "User",
      entidadeId: id,
    });
    return { id: user._id.toString(), status: user.status };
  }
}

import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtPayload, Role } from "@watergo/contracts";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { FinanceiroService } from "./financeiro.service";

@ApiTags("financeiro")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller("financeiro")
export class FinanceiroController {
  constructor(private readonly financeiroService: FinanceiroService) {}

  @Get("admin")
  @Roles(Role.ADMIN)
  admin() {
    return this.financeiroService.resumoAdmin();
  }

  @Get("fornecedor")
  @Roles(Role.FORNECEDOR)
  fornecedor(@CurrentUser() actor: JwtPayload) {
    return this.financeiroService.resumoFornecedor(actor.fornecedorId as string);
  }
}

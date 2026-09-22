import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { ContaStatus, JwtPayload } from "@watergo/contracts";
import { UsersService } from "../../users/users.service";
import { AppConfig } from "../../../config/configuration";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, "jwt") {
  constructor(
    private readonly configService: ConfigService<AppConfig, true>,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get("jwt", { infer: true }).accessSecret,
    });
  }

  async validate(payload: JwtPayload): Promise<JwtPayload> {
    const user = await this.usersService.findByIdOrNull(payload.sub);
    if (!user || user.status !== ContaStatus.ATIVA) {
      throw new UnauthorizedException("Conta inválida ou inativa");
    }
    return payload;
  }
}

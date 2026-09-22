import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import * as argon2 from "argon2";
import { nanoid } from "nanoid";
import { AuthTokensDto, ContaStatus, JwtPayload, Role } from "@watergo/contracts";
import { UsersService } from "../users/users.service";
import { ClientesService } from "../clientes/clientes.service";
import { FornecedoresService } from "../fornecedores/fornecedores.service";
import { MotoristasService } from "../motoristas/motoristas.service";
import { AuditService } from "../audit/audit.service";
import { AppConfig } from "../../config/configuration";
import { RegisterClienteDto } from "./dto/register.dto";
import { UserDocument } from "../users/schemas/user.schema";

interface RefreshTokenPayload {
  sub: string;
  jti: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly clientesService: ClientesService,
    private readonly fornecedoresService: FornecedoresService,
    private readonly motoristasService: MotoristasService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<AppConfig, true>,
    private readonly auditService: AuditService,
  ) {}

  async register(dto: RegisterClienteDto) {
    const cliente = await this.clientesService.register(dto);
    const user = await this.usersService.findById(cliente.userId);
    await this.auditService.record({
      usuarioId: user._id.toString(),
      acao: "auth.register",
      entidade: "User",
      entidadeId: user._id.toString(),
    });
    return this.issueTokens(user);
  }

  async login(email: string, senha: string, ip?: string): Promise<AuthTokensDto> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException("E-mail ou senha inválidos");
    }

    const senhaValida = await this.usersService.verifyPassword(user, senha);
    if (!senhaValida) {
      await this.auditService.record({
        usuarioId: user._id.toString(),
        acao: "auth.login_falhou",
        entidade: "User",
        entidadeId: user._id.toString(),
        metadata: { ip },
      });
      throw new UnauthorizedException("E-mail ou senha inválidos");
    }

    if (user.status !== ContaStatus.ATIVA) {
      throw new UnauthorizedException("Conta desativada. Entre em contato com o suporte.");
    }

    await this.auditService.record({
      usuarioId: user._id.toString(),
      acao: "auth.login",
      entidade: "User",
      entidadeId: user._id.toString(),
      metadata: { ip },
    });

    return this.issueTokens(user);
  }

  async refresh(refreshToken: string): Promise<AuthTokensDto> {
    let payload: RefreshTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(refreshToken, {
        secret: this.configService.get("jwt", { infer: true }).refreshSecret,
      });
    } catch {
      throw new UnauthorizedException("Refresh token inválido ou expirado");
    }

    const user = await this.usersService.findByIdOrNull(payload.sub);
    if (!user || user.status !== ContaStatus.ATIVA || !user.refreshTokenHash) {
      throw new UnauthorizedException("Sessão inválida");
    }

    if (user.refreshTokenExpiresAt && user.refreshTokenExpiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException("Sessão expirada");
    }

    const jtiValido = await argon2.verify(user.refreshTokenHash, payload.jti);
    if (!jtiValido) {
      // possível reuso de token revogado: revoga a sessão por segurança
      await this.usersService.setRefreshToken(user._id.toString(), null, null);
      throw new UnauthorizedException("Sessão inválida");
    }

    return this.issueTokens(user);
  }

  async logout(userId: string): Promise<void> {
    await this.usersService.setRefreshToken(userId, null, null);
    await this.auditService.record({
      usuarioId: userId,
      acao: "auth.logout",
      entidade: "User",
      entidadeId: userId,
    });
  }

  async me(payload: JwtPayload) {
    const user = await this.usersService.findById(payload.sub);
    return {
      id: user._id.toString(),
      email: user.email,
      nome: user.nome,
      role: user.role,
      status: user.status,
      fornecedorId: payload.fornecedorId,
    };
  }

  private async buildPayload(user: UserDocument): Promise<JwtPayload> {
    const base: JwtPayload = {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    };

    if (user.role === Role.FORNECEDOR) {
      const fornecedor = await this.fornecedoresService.findByUserId(user._id.toString());
      base.fornecedorId = fornecedor._id.toString();
    }

    if (user.role === Role.MOTORISTA) {
      const motorista = await this.motoristasService.findByUserId(user._id.toString());
      base.fornecedorId = motorista.empresaId;
    }

    return base;
  }

  private async issueTokens(user: UserDocument): Promise<AuthTokensDto> {
    const payload = await this.buildPayload(user);
    const jwtConfig = this.configService.get("jwt", { infer: true });

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: jwtConfig.accessSecret,
      expiresIn: jwtConfig.accessTtl,
    });

    const jti = nanoid(32);
    const refreshToken = await this.jwtService.signAsync(
      { sub: user._id.toString(), jti } as RefreshTokenPayload,
      { secret: jwtConfig.refreshSecret, expiresIn: `${jwtConfig.refreshTtlDays}d` },
    );

    const jtiHash = await argon2.hash(jti);
    const expiresAt = new Date(Date.now() + jwtConfig.refreshTtlDays * 24 * 60 * 60 * 1000);
    await this.usersService.setRefreshToken(user._id.toString(), jtiHash, expiresAt);

    return { accessToken, refreshToken };
  }
}

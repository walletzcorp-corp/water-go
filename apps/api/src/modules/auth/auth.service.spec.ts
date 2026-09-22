import { UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as argon2 from "argon2";
import { ContaStatus, Role } from "@watergo/contracts";
import { AuthService } from "./auth.service";

function buildConfigServiceMock() {
  return {
    get: (key: string) => {
      if (key === "jwt") {
        return {
          accessSecret: "test-access-secret",
          refreshSecret: "test-refresh-secret",
          accessTtl: "15m",
          refreshTtlDays: 30,
        };
      }
      return undefined;
    },
  } as any;
}

describe("AuthService", () => {
  let usersService: any;
  let clientesService: any;
  let fornecedoresService: any;
  let motoristasService: any;
  let auditService: any;
  let jwtService: JwtService;
  let service: AuthService;

  beforeEach(() => {
    usersService = {
      findByEmail: jest.fn(),
      verifyPassword: jest.fn(),
      setRefreshToken: jest.fn(),
      findById: jest.fn(),
      findByIdOrNull: jest.fn(),
    };
    clientesService = { register: jest.fn() };
    fornecedoresService = { findByUserId: jest.fn() };
    motoristasService = { findByUserId: jest.fn() };
    auditService = { record: jest.fn() };
    jwtService = new JwtService({});

    service = new AuthService(
      usersService,
      clientesService,
      fornecedoresService,
      motoristasService,
      jwtService,
      buildConfigServiceMock(),
      auditService,
    );
  });

  it("rejeita login com e-mail inexistente", async () => {
    usersService.findByEmail.mockResolvedValue(null);
    await expect(service.login("naoexiste@watergo.dev", "senha123")).rejects.toThrow(UnauthorizedException);
  });

  it("rejeita login com senha incorreta", async () => {
    usersService.findByEmail.mockResolvedValue({
      _id: { toString: () => "u1" },
      status: ContaStatus.ATIVA,
      role: Role.CLIENTE,
    });
    usersService.verifyPassword.mockResolvedValue(false);
    await expect(service.login("cliente@watergo.dev", "errada")).rejects.toThrow(UnauthorizedException);
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({ acao: "auth.login_falhou" }),
    );
  });

  it("rejeita login de conta inativa", async () => {
    usersService.findByEmail.mockResolvedValue({
      _id: { toString: () => "u1" },
      status: ContaStatus.INATIVA,
      role: Role.CLIENTE,
    });
    usersService.verifyPassword.mockResolvedValue(true);
    await expect(service.login("cliente@watergo.dev", "senha123")).rejects.toThrow(UnauthorizedException);
  });

  it("emite tokens válidos em login bem-sucedido e nunca expõe a senha", async () => {
    usersService.findByEmail.mockResolvedValue({
      _id: { toString: () => "u1" },
      email: "cliente@watergo.dev",
      status: ContaStatus.ATIVA,
      role: Role.CLIENTE,
    });
    usersService.verifyPassword.mockResolvedValue(true);

    const tokens = await service.login("cliente@watergo.dev", "senha123");

    expect(tokens.accessToken).toBeDefined();
    expect(tokens.refreshToken).toBeDefined();
    expect(JSON.stringify(tokens)).not.toContain("senha123");
    expect(usersService.setRefreshToken).toHaveBeenCalled();
  });

  it("gera hash de refresh token diferente do valor em texto puro", async () => {
    usersService.findByEmail.mockResolvedValue({
      _id: { toString: () => "u1" },
      email: "cliente@watergo.dev",
      status: ContaStatus.ATIVA,
      role: Role.CLIENTE,
    });
    usersService.verifyPassword.mockResolvedValue(true);

    await service.login("cliente@watergo.dev", "senha123");

    const [, storedHash] = usersService.setRefreshToken.mock.calls[0];
    expect(storedHash).not.toBeNull();
    expect(typeof storedHash).toBe("string");
    expect(storedHash.startsWith("$argon2")).toBe(true);
  });

  it("rejeita refresh token com assinatura inválida", async () => {
    await expect(service.refresh("token.invalido.aqui")).rejects.toThrow(UnauthorizedException);
  });

  it("revoga sessão ao detectar reuso de refresh token já rotacionado", async () => {
    const refreshToken = await jwtService.signAsync(
      { sub: "u1", jti: "jti-antigo" },
      { secret: "test-refresh-secret", expiresIn: "30d" },
    );

    usersService.findByIdOrNull.mockResolvedValue({
      _id: { toString: () => "u1" },
      status: ContaStatus.ATIVA,
      refreshTokenHash: await argon2.hash("jti-atual-diferente"),
      refreshTokenExpiresAt: new Date(Date.now() + 1000000),
    });

    await expect(service.refresh(refreshToken)).rejects.toThrow(UnauthorizedException);
    expect(usersService.setRefreshToken).toHaveBeenCalledWith("u1", null, null);
  });
});

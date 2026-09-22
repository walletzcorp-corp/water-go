import { Logger, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { JwtPayload, Role, roomEntrega, roomFornecedor, roomPedido, roomUsuario } from "@watergo/contracts";
import { AppConfig } from "../config/configuration";

@WebSocketGateway({
  cors: { origin: true, credentials: true },
  namespace: "/",
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger("RealtimeGateway");

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const token = this.extractToken(client);
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get("jwt", { infer: true }).accessSecret,
      });
      client.data.user = payload;
      client.join(roomUsuario(payload.sub));
      if (payload.fornecedorId) {
        client.join(roomFornecedor(payload.fornecedorId));
      }
      if (payload.role === Role.FORNECEDOR) {
        client.join("fornecedores");
      }
    } catch {
      client.emit("error", new UnauthorizedException("Token inválido").getResponse());
      client.disconnect(true);
    }
  }

  handleDisconnect(): void {
    // conexões são limpas automaticamente pelo socket.io
  }

  @SubscribeMessage("pedido.subscribe")
  subscribePedido(client: Socket, pedidoId: string): void {
    if (!client.data.user) return;
    client.join(roomPedido(pedidoId));
  }

  @SubscribeMessage("entrega.subscribe")
  subscribeEntrega(client: Socket, entregaId: string): void {
    if (!client.data.user) return;
    client.join(roomEntrega(entregaId));
  }

  emitToRoom(room: string, event: string, payload: unknown): void {
    this.server.to(room).emit(event, payload);
  }

  private extractToken(client: Socket): string {
    const authToken =
      (client.handshake.auth?.token as string | undefined) ??
      (client.handshake.query?.token as string | undefined) ??
      client.handshake.headers.authorization?.replace("Bearer ", "");
    if (!authToken) {
      throw new UnauthorizedException("Token não informado");
    }
    return authToken;
  }
}

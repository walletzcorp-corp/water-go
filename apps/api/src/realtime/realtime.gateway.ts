import { Logger, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import { JwtService } from "@nestjs/jwt";
import { Model } from "mongoose";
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
import { Pedido, PedidoDocument } from "../modules/pedidos/schemas/pedido.schema";
import { Entrega, EntregaDocument } from "../modules/entregas/schemas/entrega.schema";
import { Cliente, ClienteDocument } from "../modules/clientes/schemas/cliente.schema";
import { Motorista, MotoristaDocument } from "../modules/motoristas/schemas/motorista.schema";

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
    @InjectModel(Pedido.name) private readonly pedidoModel: Model<PedidoDocument>,
    @InjectModel(Entrega.name) private readonly entregaModel: Model<EntregaDocument>,
    @InjectModel(Cliente.name) private readonly clienteModel: Model<ClienteDocument>,
    @InjectModel(Motorista.name) private readonly motoristaModel: Model<MotoristaDocument>,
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
      if (payload.role === Role.ADMIN) {
        client.join("admin:operations");
      }
    } catch {
      client.emit("error", new UnauthorizedException("Token inválido").getResponse());
      client.disconnect(true);
    }
  }

  handleDisconnect(): void {
    // conexões são limpas automaticamente pelo socket.io
  }

  /**
   * Um cliente autenticado só pode acompanhar (via subscribe) pedidos e
   * entregas que lhe pertencem/foram atribuídos — nunca confia apenas no
   * ID enviado pelo próprio socket. ADMIN acompanha tudo; FORNECEDOR
   * acompanha a própria empresa; MOTORISTA acompanha as próprias entregas;
   * CLIENTE acompanha apenas os próprios pedidos/entregas.
   */
  @SubscribeMessage("pedido.subscribe")
  async subscribePedido(client: Socket, pedidoId: string): Promise<void> {
    const user = client.data.user as JwtPayload | undefined;
    if (!user || typeof pedidoId !== "string") return;

    if (user.role === Role.ADMIN || user.role === Role.FORNECEDOR) {
      client.join(roomPedido(pedidoId));
      return;
    }

    if (user.role === Role.CLIENTE) {
      const pedido = await this.pedidoModel.findById(pedidoId).select("clienteId");
      if (!pedido) return;
      const cliente = await this.clienteModel.findOne({ userId: user.sub }).select("_id");
      if (cliente && cliente._id.toString() === pedido.clienteId) {
        client.join(roomPedido(pedidoId));
      } else {
        this.logger.warn(`Cliente ${user.sub} tentou acompanhar pedido ${pedidoId} que não lhe pertence`);
      }
    }
  }

  @SubscribeMessage("entrega.subscribe")
  async subscribeEntrega(client: Socket, entregaId: string): Promise<void> {
    const user = client.data.user as JwtPayload | undefined;
    if (!user || typeof entregaId !== "string") return;

    const entrega = await this.entregaModel.findById(entregaId).select("fornecedorId motoristaId pedidoId");
    if (!entrega) return;

    if (user.role === Role.ADMIN) {
      client.join(roomEntrega(entregaId));
      return;
    }

    if (user.role === Role.FORNECEDOR && user.fornecedorId === entrega.fornecedorId) {
      client.join(roomEntrega(entregaId));
      return;
    }

    if (user.role === Role.MOTORISTA) {
      const motorista = await this.motoristaModel.findOne({ userId: user.sub }).select("_id");
      if (motorista && motorista._id.toString() === entrega.motoristaId) {
        client.join(roomEntrega(entregaId));
        return;
      }
      this.logger.warn(`Motorista ${user.sub} tentou acompanhar entrega ${entregaId} que não é dele`);
      return;
    }

    if (user.role === Role.CLIENTE) {
      const pedido = await this.pedidoModel.findById(entrega.pedidoId).select("clienteId");
      const cliente = await this.clienteModel.findOne({ userId: user.sub }).select("_id");
      if (pedido && cliente && cliente._id.toString() === pedido.clienteId) {
        client.join(roomEntrega(entregaId));
      } else {
        this.logger.warn(`Cliente ${user.sub} tentou acompanhar entrega ${entregaId} que não lhe pertence`);
      }
    }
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

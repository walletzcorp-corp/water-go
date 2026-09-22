import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { ContaStatus, Role } from "@watergo/contracts";
import { Cliente, ClienteDocument } from "./schemas/cliente.schema";
import { UsersService } from "../users/users.service";

export interface RegisterClienteInput {
  email: string;
  senha: string;
  nome: string;
  telefone: string;
}

@Injectable()
export class ClientesService {
  constructor(
    @InjectModel(Cliente.name) private readonly clienteModel: Model<ClienteDocument>,
    private readonly usersService: UsersService,
  ) {}

  async register(input: RegisterClienteInput): Promise<ClienteDocument> {
    const user = await this.usersService.create({
      email: input.email,
      senha: input.senha,
      nome: input.nome,
      role: Role.CLIENTE,
    });
    try {
      return await this.clienteModel.create({
        userId: user._id.toString(),
        telefone: input.telefone,
      });
    } catch (err) {
      await this.usersService.setStatus(user._id.toString(), ContaStatus.INATIVA);
      throw err;
    }
  }

  async findByUserId(userId: string): Promise<ClienteDocument> {
    const cliente = await this.clienteModel.findOne({ userId });
    if (!cliente) {
      throw new NotFoundException("Cliente não encontrado");
    }
    return cliente;
  }

  findById(id: string): Promise<ClienteDocument | null> {
    return this.clienteModel.findById(id);
  }

  list(): Promise<ClienteDocument[]> {
    return this.clienteModel.find().sort({ createdAt: -1 });
  }
}

import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { ContaStatus, Role } from "@watergo/contracts";
import { Motorista, MotoristaDocument, MotoristaStatus } from "./schemas/motorista.schema";
import { UsersService } from "../users/users.service";
import { CreateMotoristaDto } from "./dto/create-motorista.dto";

@Injectable()
export class MotoristasService {
  constructor(
    @InjectModel(Motorista.name) private readonly motoristaModel: Model<MotoristaDocument>,
    private readonly usersService: UsersService,
  ) {}

  async create(empresaId: string, input: CreateMotoristaDto): Promise<MotoristaDocument> {
    const user = await this.usersService.create({
      email: input.email,
      senha: input.senha,
      nome: input.nome,
      role: Role.MOTORISTA,
    });
    try {
      return await this.motoristaModel.create({
        userId: user._id.toString(),
        empresaId,
        telefone: input.telefone,
        cnh: input.cnh,
        status: MotoristaStatus.ATIVO,
      });
    } catch (err) {
      await this.usersService.setStatus(user._id.toString(), ContaStatus.INATIVA);
      throw err;
    }
  }

  async findByUserId(userId: string): Promise<MotoristaDocument> {
    const motorista = await this.motoristaModel.findOne({ userId });
    if (!motorista) {
      throw new NotFoundException("Motorista não encontrado");
    }
    return motorista;
  }

  async findById(id: string): Promise<MotoristaDocument> {
    const motorista = await this.motoristaModel.findById(id);
    if (!motorista) {
      throw new NotFoundException("Motorista não encontrado");
    }
    return motorista;
  }

  listByEmpresa(empresaId: string): Promise<MotoristaDocument[]> {
    return this.motoristaModel.find({ empresaId }).sort({ createdAt: -1 });
  }

  list(): Promise<MotoristaDocument[]> {
    return this.motoristaModel.find().sort({ createdAt: -1 });
  }

  countAtivos(): Promise<number> {
    return this.motoristaModel.countDocuments({ status: MotoristaStatus.ATIVO });
  }
}

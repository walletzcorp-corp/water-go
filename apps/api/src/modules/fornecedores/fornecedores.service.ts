import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { ContaStatus, Role } from "@watergo/contracts";
import { Fornecedor, FornecedorDocument } from "./schemas/fornecedor.schema";
import { UsersService } from "../users/users.service";
import { CreateFornecedorDto } from "./dto/create-fornecedor.dto";

@Injectable()
export class FornecedoresService {
  constructor(
    @InjectModel(Fornecedor.name) private readonly fornecedorModel: Model<FornecedorDocument>,
    private readonly usersService: UsersService,
  ) {}

  async create(input: CreateFornecedorDto): Promise<FornecedorDocument> {
    const existingCnpj = await this.fornecedorModel.findOne({ cnpj: input.cnpj });
    if (existingCnpj) {
      throw new ConflictException("Já existe um fornecedor com este CNPJ");
    }
    const user = await this.usersService.create({
      email: input.email,
      senha: input.senha,
      nome: input.razaoSocial,
      role: Role.FORNECEDOR,
    });
    try {
      return await this.fornecedorModel.create({
        userId: user._id.toString(),
        razaoSocial: input.razaoSocial,
        cnpj: input.cnpj,
        telefone: input.telefone,
        ativo: true,
      });
    } catch (err) {
      await this.usersService.setStatus(user._id.toString(), ContaStatus.INATIVA);
      throw err;
    }
  }

  async findByUserId(userId: string): Promise<FornecedorDocument> {
    const fornecedor = await this.fornecedorModel.findOne({ userId });
    if (!fornecedor) {
      throw new NotFoundException("Fornecedor não encontrado");
    }
    return fornecedor;
  }

  async findById(id: string): Promise<FornecedorDocument> {
    const fornecedor = await this.fornecedorModel.findById(id);
    if (!fornecedor) {
      throw new NotFoundException("Fornecedor não encontrado");
    }
    return fornecedor;
  }

  list(): Promise<FornecedorDocument[]> {
    return this.fornecedorModel.find().sort({ createdAt: -1 });
  }

  countAtivos(): Promise<number> {
    return this.fornecedorModel.countDocuments({ ativo: true });
  }
}

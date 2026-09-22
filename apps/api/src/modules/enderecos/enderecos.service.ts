import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { Endereco, EnderecoDocument } from "./schemas/endereco.schema";
import { CreateEnderecoDto } from "./dto/endereco.dto";

@Injectable()
export class EnderecosService {
  constructor(@InjectModel(Endereco.name) private readonly enderecoModel: Model<EnderecoDocument>) {}

  create(clienteId: string, dto: CreateEnderecoDto): Promise<EnderecoDocument> {
    return this.enderecoModel.create({ clienteId, ...dto });
  }

  listByCliente(clienteId: string): Promise<EnderecoDocument[]> {
    return this.enderecoModel.find({ clienteId }).sort({ createdAt: -1 });
  }

  async findById(id: string): Promise<EnderecoDocument> {
    const endereco = await this.enderecoModel.findById(id);
    if (!endereco) {
      throw new NotFoundException("Endereço não encontrado");
    }
    return endereco;
  }

  async findOwnedByCliente(id: string, clienteId: string): Promise<EnderecoDocument> {
    const endereco = await this.findById(id);
    if (endereco.clienteId !== clienteId) {
      throw new ForbiddenException("Endereço não pertence a este cliente");
    }
    return endereco;
  }

  async remove(id: string, clienteId: string): Promise<void> {
    await this.findOwnedByCliente(id, clienteId);
    await this.enderecoModel.deleteOne({ _id: id });
  }

  formatarResumo(endereco: EnderecoDocument): string {
    return `${endereco.logradouro}, ${endereco.numero} - ${endereco.bairro}, ${endereco.cidade}/${endereco.estado}`;
  }
}

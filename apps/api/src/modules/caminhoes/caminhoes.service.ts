import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { CaminhaoStatus } from "@watergo/contracts";
import { Caminhao, CaminhaoDocument } from "./schemas/caminhao.schema";
import { CreateCaminhaoDto } from "./dto/create-caminhao.dto";

@Injectable()
export class CaminhoesService {
  constructor(@InjectModel(Caminhao.name) private readonly caminhaoModel: Model<CaminhaoDocument>) {}

  async create(empresaId: string, dto: CreateCaminhaoDto): Promise<CaminhaoDocument> {
    const placa = dto.placa.toUpperCase();
    const existing = await this.caminhaoModel.findOne({ placa });
    if (existing) {
      throw new ConflictException("Já existe um caminhão com esta placa");
    }
    return this.caminhaoModel.create({
      empresaId,
      placa,
      modelo: dto.modelo,
      capacidadeLitros: dto.capacidadeLitros,
      tiposAgua: dto.tiposAgua,
      status: CaminhaoStatus.DISPONIVEL,
    });
  }

  async findById(id: string): Promise<CaminhaoDocument> {
    const caminhao = await this.caminhaoModel.findById(id);
    if (!caminhao) {
      throw new NotFoundException("Caminhão não encontrado");
    }
    return caminhao;
  }

  listByEmpresa(empresaId: string): Promise<CaminhaoDocument[]> {
    return this.caminhaoModel.find({ empresaId }).sort({ createdAt: -1 });
  }

  list(): Promise<CaminhaoDocument[]> {
    return this.caminhaoModel.find().sort({ createdAt: -1 });
  }

  async setStatus(id: string, status: CaminhaoStatus): Promise<CaminhaoDocument> {
    const caminhao = await this.caminhaoModel.findByIdAndUpdate(id, { status }, { new: true });
    if (!caminhao) {
      throw new NotFoundException("Caminhão não encontrado");
    }
    return caminhao;
  }

  async assignMotorista(id: string, motoristaId: string | null): Promise<CaminhaoDocument> {
    const caminhao = await this.caminhaoModel.findByIdAndUpdate(id, { motoristaId }, { new: true });
    if (!caminhao) {
      throw new NotFoundException("Caminhão não encontrado");
    }
    return caminhao;
  }

  async marcarEmEntrega(id: string): Promise<void> {
    await this.caminhaoModel.updateOne({ _id: id }, { status: CaminhaoStatus.EM_ENTREGA });
  }

  async liberar(id: string): Promise<void> {
    await this.caminhaoModel.updateOne({ _id: id }, { status: CaminhaoStatus.DISPONIVEL });
  }
}

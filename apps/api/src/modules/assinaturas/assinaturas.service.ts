import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { Assinatura, AssinaturaDocument } from "./schemas/assinatura.schema";
import { Entrega, EntregaDocument } from "../entregas/schemas/entrega.schema";
import { CreateAssinaturaDto } from "./dto/create-assinatura.dto";
import { STORAGE_PROVIDER, StorageProvider } from "../../storage/storage-provider";

const BASE64_IMAGE_REGEX = /^data:image\/(png|jpeg|webp);base64,(.+)$/;

@Injectable()
export class AssinaturasService {
  constructor(
    @InjectModel(Assinatura.name) private readonly assinaturaModel: Model<AssinaturaDocument>,
    @InjectModel(Entrega.name) private readonly entregaModel: Model<EntregaDocument>,
    @Inject(STORAGE_PROVIDER) private readonly storageProvider: StorageProvider,
  ) {}

  async assertPertenceAoMotorista(entregaId: string, motoristaId: string): Promise<void> {
    const entrega = await this.entregaModel.findById(entregaId);
    if (!entrega) {
      throw new NotFoundException("Entrega não encontrada");
    }
    if (entrega.motoristaId !== motoristaId) {
      throw new ForbiddenException("Entrega não pertence a este motorista");
    }
  }

  async create(entregaId: string, dto: CreateAssinaturaDto, ip?: string): Promise<AssinaturaDocument> {
    const existing = await this.assinaturaModel.findOne({ entregaId });
    if (existing) {
      throw new ConflictException("Esta entrega já possui uma assinatura registrada");
    }

    const match = BASE64_IMAGE_REGEX.exec(dto.imagemBase64);
    if (!match) {
      throw new BadRequestException("Imagem de assinatura inválida");
    }
    const mimeType = `image/${match[1]}`;
    const buffer = Buffer.from(match[2], "base64");

    const stored = await this.storageProvider.save(buffer, `assinatura.${match[1]}`, mimeType);

    return this.assinaturaModel.create({
      entregaId,
      clienteNome: dto.clienteNome,
      storageKey: stored.key,
      arquivoUrl: stored.url,
      ip: ip ?? null,
      latitude: dto.latitude ?? null,
      longitude: dto.longitude ?? null,
    });
  }

  async findByEntrega(entregaId: string): Promise<AssinaturaDocument | null> {
    return this.assinaturaModel.findOne({ entregaId });
  }

  async existsForEntrega(entregaId: string): Promise<boolean> {
    const count = await this.assinaturaModel.countDocuments({ entregaId });
    return count > 0;
  }
}

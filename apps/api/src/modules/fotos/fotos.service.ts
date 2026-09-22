import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { ALLOWED_IMAGE_MIME_TYPES } from "@watergo/config";
import { FotoTipo } from "@watergo/contracts";
import { Foto, FotoDocument } from "./schemas/foto.schema";
import { Entrega, EntregaDocument } from "../entregas/schemas/entrega.schema";
import { STORAGE_PROVIDER, StorageProvider } from "../../storage/storage-provider";

@Injectable()
export class FotosService {
  constructor(
    @InjectModel(Foto.name) private readonly fotoModel: Model<FotoDocument>,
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

  async upload(entregaId: string, tipo: FotoTipo, file: Express.Multer.File): Promise<FotoDocument> {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException("Tipo de arquivo não permitido. Envie uma imagem JPEG, PNG ou WEBP.");
    }
    const stored = await this.storageProvider.save(file.buffer, file.originalname, file.mimetype);
    return this.fotoModel.create({
      entregaId,
      tipo,
      storageKey: stored.key,
      url: stored.url,
    });
  }

  listByEntrega(entregaId: string): Promise<FotoDocument[]> {
    return this.fotoModel.find({ entregaId }).sort({ createdAt: 1 });
  }

  countByTipo(entregaId: string, tipo: FotoTipo): Promise<number> {
    return this.fotoModel.countDocuments({ entregaId, tipo });
  }
}

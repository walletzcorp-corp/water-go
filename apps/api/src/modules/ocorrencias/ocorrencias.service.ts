import { ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { NotificacaoTipo } from "@watergo/contracts";
import { Ocorrencia, OcorrenciaDocument } from "./schemas/ocorrencia.schema";
import { Entrega, EntregaDocument } from "../entregas/schemas/entrega.schema";
import { CreateOcorrenciaDto } from "./dto/create-ocorrencia.dto";
import { STORAGE_PROVIDER, StorageProvider } from "../../storage/storage-provider";
import { NotificacoesService } from "../notificacoes/notificacoes.service";
import { FornecedoresService } from "../fornecedores/fornecedores.service";

@Injectable()
export class OcorrenciasService {
  constructor(
    @InjectModel(Ocorrencia.name) private readonly ocorrenciaModel: Model<OcorrenciaDocument>,
    @InjectModel(Entrega.name) private readonly entregaModel: Model<EntregaDocument>,
    @Inject(STORAGE_PROVIDER) private readonly storageProvider: StorageProvider,
    private readonly notificacoesService: NotificacoesService,
    private readonly fornecedoresService: FornecedoresService,
  ) {}

  async assertPertenceAoMotorista(entregaId: string, motoristaId: string): Promise<EntregaDocument> {
    const entrega = await this.entregaModel.findById(entregaId);
    if (!entrega) {
      throw new NotFoundException("Entrega não encontrada");
    }
    if (entrega.motoristaId !== motoristaId) {
      throw new ForbiddenException("Entrega não pertence a este motorista");
    }
    return entrega;
  }

  async create(
    entregaId: string,
    dto: CreateOcorrenciaDto,
    file: Express.Multer.File | undefined,
  ): Promise<OcorrenciaDocument> {
    const entrega = await this.entregaModel.findById(entregaId);
    if (!entrega) {
      throw new NotFoundException("Entrega não encontrada");
    }

    let fotoUrl: string | null = null;
    if (file) {
      const stored = await this.storageProvider.save(file.buffer, file.originalname, file.mimetype);
      fotoUrl = stored.url;
    }

    const ocorrencia = await this.ocorrenciaModel.create({
      entregaId,
      tipo: dto.tipo,
      descricao: dto.descricao ?? null,
      fotoUrl,
      latitude: dto.latitude ?? null,
      longitude: dto.longitude ?? null,
    });

    const fornecedor = await this.fornecedoresService.findById(entrega.fornecedorId);
    await this.notificacoesService.notify({
      usuarioId: fornecedor.userId,
      tipo: NotificacaoTipo.OCORRENCIA_REGISTRADA,
      titulo: "Ocorrência registrada em entrega",
      mensagem: `Tipo: ${dto.tipo}`,
      metadata: { entregaId, ocorrenciaId: ocorrencia._id.toString() },
    });

    return ocorrencia;
  }

  listByEntrega(entregaId: string): Promise<OcorrenciaDocument[]> {
    return this.ocorrenciaModel.find({ entregaId }).sort({ createdAt: -1 });
  }
}

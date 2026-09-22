import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Ocorrencia, OcorrenciaSchema } from "./schemas/ocorrencia.schema";
import { Entrega, EntregaSchema } from "../entregas/schemas/entrega.schema";
import { OcorrenciasService } from "./ocorrencias.service";
import { OcorrenciasController } from "./ocorrencias.controller";
import { StorageModule } from "../../storage/storage.module";
import { MotoristasModule } from "../motoristas/motoristas.module";
import { NotificacoesModule } from "../notificacoes/notificacoes.module";
import { FornecedoresModule } from "../fornecedores/fornecedores.module";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Ocorrencia.name, schema: OcorrenciaSchema },
      { name: Entrega.name, schema: EntregaSchema },
    ]),
    StorageModule,
    MotoristasModule,
    NotificacoesModule,
    FornecedoresModule,
  ],
  controllers: [OcorrenciasController],
  providers: [OcorrenciasService],
  exports: [OcorrenciasService],
})
export class OcorrenciasModule {}

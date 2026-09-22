import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Assinatura, AssinaturaSchema } from "./schemas/assinatura.schema";
import { Entrega, EntregaSchema } from "../entregas/schemas/entrega.schema";
import { AssinaturasService } from "./assinaturas.service";
import { AssinaturasController } from "./assinaturas.controller";
import { StorageModule } from "../../storage/storage.module";
import { MotoristasModule } from "../motoristas/motoristas.module";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Assinatura.name, schema: AssinaturaSchema },
      { name: Entrega.name, schema: EntregaSchema },
    ]),
    StorageModule,
    MotoristasModule,
  ],
  controllers: [AssinaturasController],
  providers: [AssinaturasService],
  exports: [AssinaturasService],
})
export class AssinaturasModule {}

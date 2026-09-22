import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Foto, FotoSchema } from "./schemas/foto.schema";
import { Entrega, EntregaSchema } from "../entregas/schemas/entrega.schema";
import { FotosService } from "./fotos.service";
import { FotosController } from "./fotos.controller";
import { StorageModule } from "../../storage/storage.module";
import { MotoristasModule } from "../motoristas/motoristas.module";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Foto.name, schema: FotoSchema },
      { name: Entrega.name, schema: EntregaSchema },
    ]),
    StorageModule,
    MotoristasModule,
  ],
  controllers: [FotosController],
  providers: [FotosService],
  exports: [FotosService],
})
export class FotosModule {}

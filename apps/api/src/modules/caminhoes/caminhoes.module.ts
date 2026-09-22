import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Caminhao, CaminhaoSchema } from "./schemas/caminhao.schema";
import { CaminhoesService } from "./caminhoes.service";
import { CaminhoesController } from "./caminhoes.controller";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [MongooseModule.forFeature([{ name: Caminhao.name, schema: CaminhaoSchema }]), AuditModule],
  controllers: [CaminhoesController],
  providers: [CaminhoesService],
  exports: [CaminhoesService],
})
export class CaminhoesModule {}

import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Motorista, MotoristaSchema } from "./schemas/motorista.schema";
import { MotoristasService } from "./motoristas.service";
import { MotoristasController } from "./motoristas.controller";
import { UsersModule } from "../users/users.module";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Motorista.name, schema: MotoristaSchema }]),
    UsersModule,
    AuditModule,
  ],
  controllers: [MotoristasController],
  providers: [MotoristasService],
  exports: [MotoristasService],
})
export class MotoristasModule {}

import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Fornecedor, FornecedorSchema } from "./schemas/fornecedor.schema";
import { FornecedoresService } from "./fornecedores.service";
import { FornecedoresController } from "./fornecedores.controller";
import { UsersModule } from "../users/users.module";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Fornecedor.name, schema: FornecedorSchema }]),
    UsersModule,
    AuditModule,
  ],
  controllers: [FornecedoresController],
  providers: [FornecedoresService],
  exports: [FornecedoresService],
})
export class FornecedoresModule {}

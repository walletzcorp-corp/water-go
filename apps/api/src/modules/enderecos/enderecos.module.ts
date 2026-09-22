import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Endereco, EnderecoSchema } from "./schemas/endereco.schema";
import { EnderecosService } from "./enderecos.service";
import { EnderecosController } from "./enderecos.controller";
import { ClientesModule } from "../clientes/clientes.module";

@Module({
  imports: [MongooseModule.forFeature([{ name: Endereco.name, schema: EnderecoSchema }]), ClientesModule],
  controllers: [EnderecosController],
  providers: [EnderecosService],
  exports: [EnderecosService],
})
export class EnderecosModule {}

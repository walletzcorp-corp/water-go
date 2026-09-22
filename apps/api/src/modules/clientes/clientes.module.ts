import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Cliente, ClienteSchema } from "./schemas/cliente.schema";
import { ClientesService } from "./clientes.service";
import { ClientesController } from "./clientes.controller";
import { UsersModule } from "../users/users.module";

@Module({
  imports: [MongooseModule.forFeature([{ name: Cliente.name, schema: ClienteSchema }]), UsersModule],
  controllers: [ClientesController],
  providers: [ClientesService],
  exports: [ClientesService],
})
export class ClientesModule {}

import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Avaliacao, AvaliacaoSchema } from "./schemas/avaliacao.schema";
import { AvaliacoesService } from "./avaliacoes.service";
import { AvaliacoesController } from "./avaliacoes.controller";
import { EntregasModule } from "../entregas/entregas.module";
import { PedidosModule } from "../pedidos/pedidos.module";
import { ClientesModule } from "../clientes/clientes.module";

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Avaliacao.name, schema: AvaliacaoSchema }]),
    EntregasModule,
    PedidosModule,
    ClientesModule,
  ],
  controllers: [AvaliacoesController],
  providers: [AvaliacoesService],
  exports: [AvaliacoesService],
})
export class AvaliacoesModule {}

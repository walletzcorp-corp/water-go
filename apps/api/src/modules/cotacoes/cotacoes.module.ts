import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Cotacao, CotacaoSchema } from "./schemas/cotacao.schema";
import { CotacoesService } from "./cotacoes.service";
import { CotacoesController } from "./cotacoes.controller";
import { PedidosModule } from "../pedidos/pedidos.module";
import { NotificacoesModule } from "../notificacoes/notificacoes.module";
import { ClientesModule } from "../clientes/clientes.module";
import { FornecedoresModule } from "../fornecedores/fornecedores.module";
import { AuditModule } from "../audit/audit.module";
import { RealtimeModule } from "../../realtime/realtime.module";

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Cotacao.name, schema: CotacaoSchema }]),
    PedidosModule,
    NotificacoesModule,
    ClientesModule,
    FornecedoresModule,
    AuditModule,
    RealtimeModule,
  ],
  controllers: [CotacoesController],
  providers: [CotacoesService],
  exports: [CotacoesService],
})
export class CotacoesModule {}

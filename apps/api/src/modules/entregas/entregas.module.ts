import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { Entrega, EntregaSchema } from "./schemas/entrega.schema";
import { Assinatura, AssinaturaSchema } from "../assinaturas/schemas/assinatura.schema";
import { EntregasService } from "./entregas.service";
import { EntregasController } from "./entregas.controller";
import { EntregaStateMachineService } from "./domain/entrega-state-machine.service";
import { ComprovanteService } from "./comprovante.service";
import { PedidosModule } from "../pedidos/pedidos.module";
import { CaminhoesModule } from "../caminhoes/caminhoes.module";
import { MotoristasModule } from "../motoristas/motoristas.module";
import { ClientesModule } from "../clientes/clientes.module";
import { FornecedoresModule } from "../fornecedores/fornecedores.module";
import { EnderecosModule } from "../enderecos/enderecos.module";
import { NotificacoesModule } from "../notificacoes/notificacoes.module";
import { FotosModule } from "../fotos/fotos.module";
import { AssinaturasModule } from "../assinaturas/assinaturas.module";
import { OcorrenciasModule } from "../ocorrencias/ocorrencias.module";
import { UsersModule } from "../users/users.module";
import { AuditModule } from "../audit/audit.module";
import { RealtimeModule } from "../../realtime/realtime.module";
import { TrackingModule } from "../tracking/tracking.module";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Entrega.name, schema: EntregaSchema },
      { name: Assinatura.name, schema: AssinaturaSchema },
    ]),
    PedidosModule,
    CaminhoesModule,
    MotoristasModule,
    ClientesModule,
    FornecedoresModule,
    EnderecosModule,
    NotificacoesModule,
    FotosModule,
    AssinaturasModule,
    OcorrenciasModule,
    UsersModule,
    AuditModule,
    RealtimeModule,
    TrackingModule,
  ],
  controllers: [EntregasController],
  providers: [EntregasService, EntregaStateMachineService, ComprovanteService],
  exports: [EntregasService],
})
export class EntregasModule {}

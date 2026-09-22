import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { PedidoStatus, TipoAgua } from "@watergo/contracts";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type PedidoDocument = HydratedDocument<Pedido>;

@Schema(baseSchemaOptions)
export class Pedido {
  _id!: Types.ObjectId;

  @Prop({ required: true, index: true })
  clienteId!: string;

  @Prop({ required: true })
  enderecoId!: string;

  @Prop({ required: true, enum: TipoAgua })
  tipoAgua!: TipoAgua;

  @Prop({ required: true })
  quantidadeLitros!: number;

  @Prop({ required: true })
  dataEntrega!: Date;

  @Prop({ type: String, default: null })
  observacoes!: string | null;

  @Prop({ required: true, enum: PedidoStatus, default: PedidoStatus.ABERTO, index: true })
  status!: PedidoStatus;

  @Prop({ type: String, default: null })
  fornecedorSelecionadoId!: string | null;

  @Prop({ type: String, default: null })
  cotacaoSelecionadaId!: string | null;

  @Prop({ type: Number, default: null })
  valor!: number | null;
}

export const PedidoSchema = SchemaFactory.createForClass(Pedido);

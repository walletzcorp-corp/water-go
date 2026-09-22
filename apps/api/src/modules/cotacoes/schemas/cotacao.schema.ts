import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { CotacaoStatus } from "@watergo/contracts";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type CotacaoDocument = HydratedDocument<Cotacao>;

@Schema(baseSchemaOptions)
export class Cotacao {
  _id!: Types.ObjectId;

  @Prop({ required: true, index: true })
  pedidoId!: string;

  @Prop({ required: true, index: true })
  fornecedorId!: string;

  @Prop({ required: true })
  preco!: number;

  @Prop({ required: true })
  previsaoEntrega!: Date;

  @Prop({ type: String, default: null })
  mensagem!: string | null;

  @Prop({ required: true, enum: CotacaoStatus, default: CotacaoStatus.ENVIADA, index: true })
  status!: CotacaoStatus;
}

export const CotacaoSchema = SchemaFactory.createForClass(Cotacao);
CotacaoSchema.index({ pedidoId: 1, fornecedorId: 1 }, { unique: true });

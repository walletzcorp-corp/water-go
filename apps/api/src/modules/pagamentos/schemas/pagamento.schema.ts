import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { PagamentoMetodo, PagamentoStatus } from "@watergo/contracts";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type PagamentoDocument = HydratedDocument<Pagamento>;

@Schema(baseSchemaOptions)
export class Pagamento {
  _id!: Types.ObjectId;

  @Prop({ required: true, unique: true, index: true })
  pedidoId!: string;

  @Prop({ required: true, enum: PagamentoMetodo })
  metodo!: PagamentoMetodo;

  @Prop({ required: true, enum: PagamentoStatus, default: PagamentoStatus.PENDENTE, index: true })
  status!: PagamentoStatus;

  @Prop({ required: true })
  valor!: number;

  @Prop({ type: String, default: null })
  gatewayReferencia!: string | null;

  @Prop({ type: String, default: null })
  motivoIndisponivel!: string | null;
}

export const PagamentoSchema = SchemaFactory.createForClass(Pagamento);

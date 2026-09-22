import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { EntregaStatus } from "@watergo/contracts";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type EntregaDocument = HydratedDocument<Entrega>;

@Schema(baseSchemaOptions)
export class Entrega {
  _id!: Types.ObjectId;

  @Prop({ required: true, unique: true, index: true })
  pedidoId!: string;

  @Prop({ required: true, index: true })
  fornecedorId!: string;

  @Prop({ required: true, index: true })
  motoristaId!: string;

  @Prop({ required: true })
  caminhaoId!: string;

  @Prop({ required: true })
  enderecoId!: string;

  @Prop({ required: true, enum: EntregaStatus, default: EntregaStatus.AGUARDANDO, index: true })
  status!: EntregaStatus;

  @Prop({ type: Number, default: null })
  chegadaLatitude!: number | null;

  @Prop({ type: Number, default: null })
  chegadaLongitude!: number | null;

  @Prop({ type: Date, default: null })
  chegadaEm!: Date | null;

  @Prop({ type: Date, default: null })
  finalizadaEm!: Date | null;
}

export const EntregaSchema = SchemaFactory.createForClass(Entrega);

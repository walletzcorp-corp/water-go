import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type AvaliacaoDocument = HydratedDocument<Avaliacao>;

@Schema(baseSchemaOptions)
export class Avaliacao {
  _id!: Types.ObjectId;

  @Prop({ required: true, unique: true, index: true })
  entregaId!: string;

  @Prop({ required: true })
  clienteId!: string;

  @Prop({ required: true, index: true })
  fornecedorId!: string;

  @Prop({ required: true, min: 1, max: 5 })
  nota!: number;

  @Prop({ type: String, default: null })
  comentario!: string | null;
}

export const AvaliacaoSchema = SchemaFactory.createForClass(Avaliacao);

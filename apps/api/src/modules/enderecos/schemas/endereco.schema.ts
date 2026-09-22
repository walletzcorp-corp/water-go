import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type EnderecoDocument = HydratedDocument<Endereco>;

@Schema(baseSchemaOptions)
export class Endereco {
  _id!: Types.ObjectId;

  @Prop({ required: true, index: true })
  clienteId!: string;

  @Prop({ required: true })
  label!: string;

  @Prop({ required: true })
  logradouro!: string;

  @Prop({ required: true })
  numero!: string;

  @Prop({ type: String, default: null })
  complemento!: string | null;

  @Prop({ required: true })
  bairro!: string;

  @Prop({ required: true })
  cidade!: string;

  @Prop({ required: true, uppercase: true })
  estado!: string;

  @Prop({ required: true })
  cep!: string;

  @Prop({ type: Number, default: null })
  latitude!: number | null;

  @Prop({ type: Number, default: null })
  longitude!: number | null;
}

export const EnderecoSchema = SchemaFactory.createForClass(Endereco);

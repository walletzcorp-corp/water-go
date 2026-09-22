import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type FornecedorDocument = HydratedDocument<Fornecedor>;

@Schema(baseSchemaOptions)
export class Fornecedor {
  _id!: Types.ObjectId;

  @Prop({ required: true, unique: true, index: true })
  userId!: string;

  @Prop({ required: true })
  razaoSocial!: string;

  @Prop({ required: true, unique: true })
  cnpj!: string;

  @Prop({ required: true })
  telefone!: string;

  @Prop({ default: true })
  ativo!: boolean;
}

export const FornecedorSchema = SchemaFactory.createForClass(Fornecedor);

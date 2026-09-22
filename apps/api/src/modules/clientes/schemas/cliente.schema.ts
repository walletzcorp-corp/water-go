import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type ClienteDocument = HydratedDocument<Cliente>;

@Schema(baseSchemaOptions)
export class Cliente {
  _id!: Types.ObjectId;

  @Prop({ required: true, unique: true, index: true })
  userId!: string;

  @Prop({ required: true })
  telefone!: string;

  @Prop({ type: String, default: null })
  cpfCnpj!: string | null;
}

export const ClienteSchema = SchemaFactory.createForClass(Cliente);

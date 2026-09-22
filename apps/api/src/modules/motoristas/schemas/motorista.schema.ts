import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type MotoristaDocument = HydratedDocument<Motorista>;

export enum MotoristaStatus {
  ATIVO = "ATIVO",
  INATIVO = "INATIVO",
}

@Schema(baseSchemaOptions)
export class Motorista {
  _id!: Types.ObjectId;

  @Prop({ required: true, unique: true, index: true })
  userId!: string;

  @Prop({ required: true, index: true })
  empresaId!: string;

  @Prop({ required: true })
  telefone!: string;

  @Prop({ required: true })
  cnh!: string;

  @Prop({ required: true, enum: MotoristaStatus, default: MotoristaStatus.ATIVO, index: true })
  status!: MotoristaStatus;
}

export const MotoristaSchema = SchemaFactory.createForClass(Motorista);

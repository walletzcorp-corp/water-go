import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { FotoTipo } from "@watergo/contracts";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type FotoDocument = HydratedDocument<Foto>;

@Schema(baseSchemaOptions)
export class Foto {
  _id!: Types.ObjectId;

  @Prop({ required: true, index: true })
  entregaId!: string;

  @Prop({ required: true, enum: FotoTipo })
  tipo!: FotoTipo;

  @Prop({ required: true })
  storageKey!: string;

  @Prop({ required: true })
  url!: string;
}

export const FotoSchema = SchemaFactory.createForClass(Foto);

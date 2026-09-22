import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { OcorrenciaTipo } from "@watergo/contracts";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type OcorrenciaDocument = HydratedDocument<Ocorrencia>;

@Schema(baseSchemaOptions)
export class Ocorrencia {
  _id!: Types.ObjectId;

  @Prop({ required: true, index: true })
  entregaId!: string;

  @Prop({ required: true, enum: OcorrenciaTipo })
  tipo!: OcorrenciaTipo;

  @Prop({ type: String, default: null })
  descricao!: string | null;

  @Prop({ type: String, default: null })
  fotoUrl!: string | null;

  @Prop({ type: Number, default: null })
  latitude!: number | null;

  @Prop({ type: Number, default: null })
  longitude!: number | null;
}

export const OcorrenciaSchema = SchemaFactory.createForClass(Ocorrencia);

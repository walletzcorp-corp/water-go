import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type RastreamentoPontoDocument = HydratedDocument<RastreamentoPonto>;

@Schema(baseSchemaOptions)
export class RastreamentoPonto {
  _id!: Types.ObjectId;

  @Prop({ required: true })
  entregaId!: string;

  @Prop({ required: true })
  motoristaId!: string;

  @Prop({ required: true })
  latitude!: number;

  @Prop({ required: true })
  longitude!: number;

  @Prop({ type: Number, default: null })
  velocidade!: number | null;

  @Prop({ type: Number, default: null })
  accuracy!: number | null;

  @Prop({ type: Number, default: null })
  altitude!: number | null;

  @Prop({ type: Number, default: null })
  heading!: number | null;

  @Prop({ type: String, default: "gps" })
  source!: string;

  @Prop({ required: true })
  dataHora!: Date;
}

export const RastreamentoPontoSchema = SchemaFactory.createForClass(RastreamentoPonto);
RastreamentoPontoSchema.index({ entregaId: 1, dataHora: -1 });
RastreamentoPontoSchema.index({ motoristaId: 1, dataHora: -1 });

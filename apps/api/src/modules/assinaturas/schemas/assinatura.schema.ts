import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type AssinaturaDocument = HydratedDocument<Assinatura>;

@Schema(baseSchemaOptions)
export class Assinatura {
  _id!: Types.ObjectId;

  @Prop({ required: true, unique: true, index: true })
  entregaId!: string;

  @Prop({ required: true })
  clienteNome!: string;

  @Prop({ required: true })
  storageKey!: string;

  @Prop({ required: true })
  arquivoUrl!: string;

  @Prop({ type: String, default: null })
  ip!: string | null;

  @Prop({ type: Number, default: null })
  latitude!: number | null;

  @Prop({ type: Number, default: null })
  longitude!: number | null;
}

export const AssinaturaSchema = SchemaFactory.createForClass(Assinatura);

import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { CaminhaoStatus, TipoAgua } from "@watergo/contracts";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type CaminhaoDocument = HydratedDocument<Caminhao>;

@Schema(baseSchemaOptions)
export class Caminhao {
  _id!: Types.ObjectId;

  @Prop({ required: true, index: true })
  empresaId!: string;

  @Prop({ required: true, unique: true, uppercase: true, trim: true })
  placa!: string;

  @Prop({ required: true })
  modelo!: string;

  @Prop({ required: true })
  capacidadeLitros!: number;

  @Prop({ required: true, type: [String], enum: TipoAgua })
  tiposAgua!: TipoAgua[];

  @Prop({ required: true, enum: CaminhaoStatus, default: CaminhaoStatus.DISPONIVEL, index: true })
  status!: CaminhaoStatus;

  @Prop({ type: String, default: null })
  motoristaId!: string | null;
}

export const CaminhaoSchema = SchemaFactory.createForClass(Caminhao);

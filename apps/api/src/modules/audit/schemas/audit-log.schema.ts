import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type AuditLogDocument = HydratedDocument<AuditLog>;

@Schema(baseSchemaOptions)
export class AuditLog {
  _id!: Types.ObjectId;

  @Prop({ required: true, index: true })
  usuarioId!: string;

  @Prop({ required: true, index: true })
  acao!: string;

  @Prop({ required: true })
  entidade!: string;

  @Prop({ required: true, index: true })
  entidadeId!: string;

  @Prop({ type: Object, default: {} })
  metadata!: Record<string, unknown>;

  @Prop({ required: true, default: Date.now, index: true })
  dataHora!: Date;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);

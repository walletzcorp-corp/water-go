import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { NotificacaoTipo } from "@watergo/contracts";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type NotificacaoDocument = HydratedDocument<Notificacao>;

@Schema(baseSchemaOptions)
export class Notificacao {
  _id!: Types.ObjectId;

  @Prop({ required: true, index: true })
  usuarioId!: string;

  @Prop({ required: true, enum: NotificacaoTipo })
  tipo!: NotificacaoTipo;

  @Prop({ required: true })
  titulo!: string;

  @Prop({ required: true })
  mensagem!: string;

  @Prop({ default: false, index: true })
  lida!: boolean;

  @Prop({ type: Object, default: {} })
  metadata!: Record<string, unknown>;
}

export const NotificacaoSchema = SchemaFactory.createForClass(Notificacao);

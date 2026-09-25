import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import { ContaStatus, Role } from "@watergo/contracts";
import { baseSchemaOptions } from "../../../common/database/schema-options";

export type UserDocument = HydratedDocument<User>;

@Schema(baseSchemaOptions)
export class User {
  _id!: Types.ObjectId;

  @Prop({ required: true, unique: true, lowercase: true, trim: true, index: true })
  email!: string;

  @Prop({ required: true })
  passwordHash!: string;

  @Prop({ required: true })
  nome!: string;

  @Prop({ required: true, enum: Role, index: true })
  role!: Role;

  @Prop({ required: true, enum: ContaStatus, default: ContaStatus.ATIVA })
  status!: ContaStatus;

  @Prop({ type: String, default: null })
  refreshTokenHash!: string | null;

  @Prop({ type: Date, default: null })
  refreshTokenExpiresAt!: Date | null;

  @Prop({ type: String, default: null })
  deviceToken!: string | null;

  @Prop({ type: String, default: null })
  resetPasswordTokenHash!: string | null;

  @Prop({ type: Date, default: null })
  resetPasswordExpiresAt!: Date | null;
}

export const UserSchema = SchemaFactory.createForClass(User);

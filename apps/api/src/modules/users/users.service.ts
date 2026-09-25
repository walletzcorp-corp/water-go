import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import * as argon2 from "argon2";
import { ContaStatus, Role } from "@watergo/contracts";
import { User, UserDocument } from "./schemas/user.schema";

export interface CreateUserInput {
  email: string;
  senha: string;
  nome: string;
  role: Role;
}

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly userModel: Model<UserDocument>) {}

  async create(input: CreateUserInput): Promise<UserDocument> {
    const existing = await this.userModel.findOne({ email: input.email.toLowerCase() });
    if (existing) {
      throw new ConflictException("Já existe um usuário com este e-mail");
    }
    const passwordHash = await argon2.hash(input.senha);
    return this.userModel.create({
      email: input.email.toLowerCase(),
      passwordHash,
      nome: input.nome,
      role: input.role,
      status: ContaStatus.ATIVA,
    });
  }

  findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase() });
  }

  async findById(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(id);
    if (!user) {
      throw new NotFoundException("Usuário não encontrado");
    }
    return user;
  }

  async findByIdOrNull(id: string): Promise<UserDocument | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return this.userModel.findById(id);
  }

  async setRefreshToken(userId: string, hash: string | null, expiresAt: Date | null): Promise<void> {
    await this.userModel.updateOne(
      { _id: userId },
      { refreshTokenHash: hash, refreshTokenExpiresAt: expiresAt },
    );
  }

  async setDeviceToken(userId: string, deviceToken: string): Promise<void> {
    await this.userModel.updateOne({ _id: userId }, { deviceToken });
  }

  async setResetPasswordToken(userId: string, hash: string | null, expiresAt: Date | null): Promise<void> {
    await this.userModel.updateOne(
      { _id: userId },
      { resetPasswordTokenHash: hash, resetPasswordExpiresAt: expiresAt },
    );
  }

  async updatePassword(userId: string, novaSenha: string): Promise<void> {
    const passwordHash = await argon2.hash(novaSenha);
    await this.userModel.updateOne({ _id: userId }, { passwordHash });
  }

  async setStatus(userId: string, status: ContaStatus): Promise<UserDocument> {
    const user = await this.userModel.findByIdAndUpdate(userId, { status }, { new: true });
    if (!user) {
      throw new NotFoundException("Usuário não encontrado");
    }
    return user;
  }

  list(): Promise<UserDocument[]> {
    return this.userModel.find().sort({ createdAt: -1 });
  }

  async verifyPassword(user: UserDocument, senha: string): Promise<boolean> {
    return argon2.verify(user.passwordHash, senha);
  }
}

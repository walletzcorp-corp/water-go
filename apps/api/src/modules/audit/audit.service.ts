import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { AuditLog, AuditLogDocument } from "./schemas/audit-log.schema";

const SENSITIVE_KEYS = ["senha", "password", "passwordHash", "token", "refreshToken", "accessToken", "secret"];

function sanitize(metadata: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (SENSITIVE_KEYS.some((sensitive) => key.toLowerCase().includes(sensitive.toLowerCase()))) {
      continue;
    }
    clean[key] = value;
  }
  return clean;
}

export interface RecordAuditInput {
  usuarioId: string;
  acao: string;
  entidade: string;
  entidadeId: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(@InjectModel(AuditLog.name) private readonly auditModel: Model<AuditLogDocument>) {}

  async record(input: RecordAuditInput): Promise<void> {
    await this.auditModel.create({
      usuarioId: input.usuarioId,
      acao: input.acao,
      entidade: input.entidade,
      entidadeId: input.entidadeId,
      metadata: input.metadata ? sanitize(input.metadata) : {},
      dataHora: new Date(),
    });
  }

  async list(limit = 200) {
    return this.auditModel.find().sort({ dataHora: -1 }).limit(limit);
  }
}

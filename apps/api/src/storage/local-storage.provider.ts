import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { nanoid } from "nanoid";
import { AppConfig } from "../config/configuration";
import { StorageProvider, StoredFile } from "./storage-provider";

@Injectable()
export class LocalStorageProvider implements StorageProvider {
  constructor(private readonly configService: ConfigService<AppConfig, true>) {}

  async save(buffer: Buffer, filename: string, _mimeType: string): Promise<StoredFile> {
    const uploadDir = this.configService.get("uploadDir", { infer: true });
    await mkdir(uploadDir, { recursive: true });
    const ext = filename.includes(".") ? filename.split(".").pop() : "bin";
    const key = `${nanoid(16)}.${ext}`;
    await writeFile(join(uploadDir, key), buffer);
    return { key, url: this.getPublicUrl(key) };
  }

  getPublicUrl(key: string): string {
    return `/uploads/${key}`;
  }
}

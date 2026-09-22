export interface StoredFile {
  key: string;
  url: string;
}

export const STORAGE_PROVIDER = "STORAGE_PROVIDER";

export interface StorageProvider {
  save(buffer: Buffer, filename: string, mimeType: string): Promise<StoredFile>;
  getPublicUrl(key: string): string;
}

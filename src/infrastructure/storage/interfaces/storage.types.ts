export interface UploadedFile {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

export interface UploadStorageOptions {
  folderPath: string;
  uploadedById?: string;
}

export interface StoredFileResponse {
  id: string;
  fileName: string;
  originalName: string | null;
  mimeType: string;
  fileSize: string;
  folderPath: string;
  createdAt: Date;
}
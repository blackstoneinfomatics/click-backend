import { Readable } from 'stream';
import {
  SharePointFileMetadata,
  SharePointUploadResult,
} from '../providers/sharepoint/sharepoint.types';

export interface StorageProviderInterface {
  uploadFile(
    folderPath: string,
    fileName: string,
    buffer: Buffer,
    mimeType: string,
  ): Promise<SharePointUploadResult>;

  getFile(itemId: string): Promise<SharePointFileMetadata>;

  downloadFile(itemId: string): Promise<{
    stream: Readable;
    contentType: string;
    contentLength?: number;
  }>;

  deleteFile(itemId: string): Promise<void>;
}
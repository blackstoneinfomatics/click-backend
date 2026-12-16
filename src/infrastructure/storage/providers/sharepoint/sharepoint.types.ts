import { Readable } from 'stream';

export interface SharePointUploadResult {
  id: string;
  name: string;
  size: number;
  webUrl?: string;
  parentReference?: {
    driveId?: string;
    path?: string;
  };
  file?: {
    mimeType?: string;
  };
}

export interface SharePointFileMetadata {
  id: string;
  name: string;
  size: number;
  webUrl?: string;
  file?: {
    mimeType?: string;
  };
  deleted?: boolean;
}

export interface SharePointDownloadResult {
  stream: Readable;
  contentType: string;
  contentLength?: number;
}
import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@microsoft/microsoft-graph-client';
import { ClientSecretCredential } from '@azure/identity';
import { TokenCredentialAuthenticationProvider } from
  '@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials';
import axios from 'axios';
import { Readable } from 'stream';

import {
  SharePointUploadResult,
  SharePointFileMetadata,
} from './sharepoint.types';

@Injectable()
export class SharePointProvider {
  private readonly logger = new Logger(SharePointProvider.name);
  private readonly graphClient: Client;
  private readonly driveId: string;

  constructor(private readonly configService: ConfigService) {
    const credential = new ClientSecretCredential(
      this.configService.getOrThrow<string>('sharepoint.tenantId'),
      this.configService.getOrThrow<string>('sharepoint.clientId'),
      this.configService.getOrThrow<string>('sharepoint.clientSecret'),
    );

    const authProvider = new TokenCredentialAuthenticationProvider(
      credential,
      {
        scopes: ['https://graph.microsoft.com/.default'],
      },
    );

    this.graphClient = Client.initWithMiddleware({ authProvider });

    this.driveId = this.configService.getOrThrow<string>(
      'sharepoint.driveId',
    );
  }

  async getDriveDetails() {
    return this.graphClient
      .api(`/drives/${this.driveId}`)
      .select('id,name,driveType')
      .get();
  }

  async uploadFile(
    folderPath: string,
    fileName: string,
    buffer: Buffer,
    mimeType: string,
  ): Promise<SharePointUploadResult> {
    try {
      const safePath = folderPath
        .split('/')
        .filter(Boolean)
        .map(encodeURIComponent)
        .join('/');

      const safeName = encodeURIComponent(fileName);

      const result = await this.graphClient
        .api(`/drives/${this.driveId}/root:/${safePath}/${safeName}:/content`)
        .header('Content-Type', mimeType)
        .put(buffer);

      return result as SharePointUploadResult;
    } catch (error) {
      this.logger.error('SharePoint upload failed', error);
      throw new InternalServerErrorException(
        'Unable to upload file to SharePoint',
      );
    }
  }

  async getFile(itemId: string): Promise<SharePointFileMetadata> {
    try {
      const result = await this.graphClient
        .api(`/drives/${this.driveId}/items/${encodeURIComponent(itemId)}`)
        .select('id,name,size,webUrl,file')
        .get();

      return result as SharePointFileMetadata;
    } catch (error) {
      this.logger.error('SharePoint metadata retrieval failed', error);
      throw new NotFoundException('SharePoint file not found');
    }
  }

 async downloadFile(itemId: string) {
  try {
    const metadata = await this.graphClient
      .api(`/drives/${this.driveId}/items/${encodeURIComponent(itemId)}`)
      .get();

    const downloadUrl = metadata['@microsoft.graph.downloadUrl'];

    if (!downloadUrl) {
      throw new NotFoundException(
        'SharePoint download URL unavailable',
      );
    }

    const response = await axios.get(downloadUrl, {
      responseType: 'stream',
      timeout: 60000,
      maxRedirects: 5,
    });

    return {
      stream: response.data as Readable,
      contentType:
        metadata.file?.mimeType ?? 'application/octet-stream',
      contentLength: Number(metadata.size),
      fileName: metadata.name,
    };
  } catch (error) {
    this.logger.error(
      'SharePoint download failed',
      error instanceof Error ? error.stack : String(error),
    );

    if (error instanceof NotFoundException) {
      throw error;
    }

    throw new InternalServerErrorException(
      'Unable to download file from SharePoint',
    );
  }
}

  async deleteFile(itemId: string): Promise<void> {
    try {
      await this.graphClient
        .api(`/drives/${this.driveId}/items/${encodeURIComponent(itemId)}`)
        .delete();
    } catch (error) {
      this.logger.error('SharePoint deletion failed', error);
      throw new InternalServerErrorException(
        'Unable to delete file from SharePoint',
      );
    }
  }
}
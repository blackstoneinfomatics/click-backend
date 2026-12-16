import {
  Injectable,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { StoredFile } from '@prisma/client';

import { SharePointProvider } from './providers/sharepoint/sharepoint.provider';
import { StoredFileRepository } from './repositories/stored-file.repository';
import { UploadedFile, StoredFileResponse } from './interfaces/storage.types';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);

  private readonly allowedFolders = [
    'users/drivers',
    'users/riders',
    'vehicles/driver-vehicles',
    'vehicles/vehicle-documents',
    'documents/identity',
    'vehicles/vehicle-types',
    'documents/licenses',
    'documents/insurance',
    'branding/logos',
    'branding/banners',
    'general',
  ];

  private readonly allowedMimeTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
  ];

  private readonly maxFileSize = 10 * 1024 * 1024;

  constructor(
    private readonly sharePointProvider: SharePointProvider,
    private readonly storedFileRepository: StoredFileRepository,
  ) {}

  async upload(
    file: UploadedFile,
    folderPath: string,
    uploadedById?: string,
  ): Promise<StoredFileResponse> {
    this.validateFile(file);
    this.validateFolder(folderPath);

    const extension = extname(file.originalname).toLowerCase();
    const fileName = `${randomUUID()}${extension}`;

    const uploaded = await this.sharePointProvider.uploadFile(
      folderPath,
      fileName,
      file.buffer,
      file.mimetype,
    );

    try {
      const storedFile = await this.storedFileRepository.create({
        driveId: uploaded.parentReference?.driveId ?? '',
        itemId: uploaded.id,
        fileName: uploaded.name,
        originalName: file.originalname,
        mimeType: file.mimetype,
        fileSize: BigInt(uploaded.size),
        folderPath,
        webUrl: uploaded.webUrl,
        uploadedById,
      });

      return this.formatFile(storedFile);
    } catch (error) {
      // Compensate if PostgreSQL persistence fails after SharePoint upload.
      try {
        await this.sharePointProvider.deleteFile(uploaded.id);
      } catch (cleanupError) {
        this.logger.error(
          `Orphaned SharePoint file requires cleanup: ${uploaded.id}`,
          cleanupError,
        );
      }

      this.logger.error('StoredFile metadata persistence failed', error);

      throw new InternalServerErrorException(
        'File upload could not be completed',
      );
    }
  }

  async getMetadata(id: string): Promise<StoredFileResponse> {
    const file = await this.storedFileRepository.findById(id);

    if (!file) {
      throw new NotFoundException('File not found');
    }

    return this.formatFile(file);
  }

  async getOwnedMetadata(
    id: string,
    userId: string,
  ): Promise<StoredFileResponse> {
    const file = await this.storedFileRepository.findOwnedFile(id, userId);

    if (!file) {
      throw new NotFoundException('File not found');
    }

    return this.formatFile(file);
  }

  async downloadById(id: string) {
    const file = await this.storedFileRepository.findById(id);

    if (!file) {
      throw new NotFoundException('File not found');
    }

    return this.sharePointProvider.downloadFile(file.itemId);
  }

  async downloadOwnedFile(id: string, userId: string) {
    const file = await this.storedFileRepository.findOwnedFile(id, userId);

    if (!file) {
      throw new NotFoundException('File not found');
    }

    return this.sharePointProvider.downloadFile(file.itemId);
  }

  async deleteOwnedFile(id: string, userId: string): Promise<void> {
    const file = await this.storedFileRepository.findOwnedFile(id, userId);

    if (!file) {
      throw new NotFoundException('File not found');
    }

    // Delete SharePoint object first, then mark metadata deleted.
    await this.sharePointProvider.deleteFile(file.itemId);
    await this.storedFileRepository.softDelete(file.id);
  }

  private validateFile(file: UploadedFile): void {
    if (!file?.buffer?.length) {
      throw new BadRequestException('File is empty');
    }

    if (file.size > this.maxFileSize) {
      throw new BadRequestException('Maximum file size is 10 MB');
    }

    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Unsupported file type');
    }

    if (file.buffer.length !== file.size) {
      throw new BadRequestException('Invalid file size');
    }
  }

  private validateFolder(folderPath: string): void {
    const valid = this.allowedFolders.some(
      (folder) => folderPath === folder || folderPath.startsWith(`${folder}/`),
    );

    if (!valid || folderPath.includes('..')) {
      throw new BadRequestException('Invalid storage folder');
    }
  }

  async deleteFileById(id: string): Promise<void> {
    const file = await this.storedFileRepository.findById(id);

    if (!file) {
      return;
    }

    await this.sharePointProvider.deleteFile(file.itemId);

    await this.storedFileRepository.softDelete(file.id);
  }

  private formatFile(file: StoredFile): StoredFileResponse {
    return {
      id: file.id,
      fileName: file.fileName,
      originalName: file.originalName,
      mimeType: file.mimeType,
      fileSize: file.fileSize.toString(),
      folderPath: file.folderPath,
      createdAt: file.createdAt,
    };
  }
}

import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';

import { StorageService } from './storage.service';
import { UploadFileDto } from './dto/upload-file.dto';
import type { UploadedFile as UploadedFileType } from './interfaces/storage.types';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import type { JwtVerifyClaims } from '../../../src/modules/auth/jwt/interfaces/jwtclaims.interface';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { ROLES } from '@/common/constants/roles.constants';
import { Roles } from '@/modules/auth/decorators/roles.decorator';

@Controller({
  path: 'storage',
  version: '1',
})
@Roles(ROLES.DRIVER,ROLES.RIDER,ROLES.SUPER_ADMIN)
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1,
      },
    }),
  )
  @ResponseMessage('File Upload Successfuly')
  async upload(
    @UploadedFile() file: UploadedFileType,
    @Body() dto: UploadFileDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    const folderPath = `${dto.folder}/${dto.entityFolder}`;

    return this.storageService.upload(file, folderPath, user.sub);
  }

  @Get(':fileId')
  @ResponseMessage('File Retrive Successfull')
  async getMetadata(
    @Param('fileId') fileId: string,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.storageService.getOwnedMetadata(fileId, user.sub);
  }

  @Get(':fileId/download')
  @ResponseMessage('File Download Successfull')
  async download(
    @Param('fileId') fileId: string,
    @CurrentUser() user: JwtVerifyClaims,
    @Res() response: Response,
  ) {
    const result = await this.storageService.downloadOwnedFile(
      fileId,
      user.sub,
    );

    response.set({
      'Content-Type': result.contentType,
      'Content-Length': String(result.contentLength),
      'Content-Disposition': `inline; filename="${encodeURIComponent(result.fileName)}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });

    result.stream.pipe(response);
  }

  @Delete(':fileId')
  @ResponseMessage('File Deleted Successfull')
  async delete(
    @Param('fileId') fileId: string,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    await this.storageService.deleteOwnedFile(fileId, user.sub);

    return {
      message: 'File deleted successfully',
    };
  }
}

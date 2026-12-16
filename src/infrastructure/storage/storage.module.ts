import { Global, Module } from '@nestjs/common';

import { StorageController } from './storage.controller';
import { StorageService } from './storage.service';
import { SharePointProvider } from './providers/sharepoint/sharepoint.provider';
import { StoredFileRepository } from './repositories/stored-file.repository';

@Global()
@Module({
  controllers: [StorageController],
  providers: [
    StorageService,
    SharePointProvider,
    StoredFileRepository,
  ],
  exports: [
    StorageService,
    StoredFileRepository,
  ],
})
export class StorageModule {}
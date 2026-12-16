import { Injectable } from '@nestjs/common';
import { Prisma, StoredFile } from '@prisma/client';
import { PrismaService } from '@/infrastructure/database/prisma.service';

@Injectable()
export class StoredFileRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    data: Prisma.StoredFileUncheckedCreateInput,
  ): Promise<StoredFile> {
    return this.prisma.storedFile.create({ data });
  }

  async findById(id: string): Promise<StoredFile | null> {
    return this.prisma.storedFile.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });
  }

  async findByItemId(itemId: string): Promise<StoredFile | null> {
    return this.prisma.storedFile.findFirst({
      where: {
        itemId,
        deletedAt: null,
      },
    });
  }

  async findOwnedFile(
    id: string,
    uploadedById: string,
  ): Promise<StoredFile | null> {
    return this.prisma.storedFile.findFirst({
      where: {
        id,
        uploadedById,
        deletedAt: null,
      },
    });
  }

  async softDelete(id: string): Promise<StoredFile> {
    return this.prisma.storedFile.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async createWithTransaction(
    tx: Prisma.TransactionClient,
    data: Prisma.StoredFileUncheckedCreateInput,
  ): Promise<StoredFile> {
    return tx.storedFile.create({ data });
  }
}
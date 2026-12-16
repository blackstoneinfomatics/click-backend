-- CreateEnum
CREATE TYPE "StorageProvider" AS ENUM ('SHAREPOINT');

-- CreateTable
CREATE TABLE "stored_files" (
    "id" UUID NOT NULL,
    "provider" "StorageProvider" NOT NULL DEFAULT 'SHAREPOINT',
    "driveId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" BIGINT NOT NULL,
    "folderPath" TEXT NOT NULL,
    "webUrl" TEXT,
    "uploadedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stored_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "stored_files_itemId_key" ON "stored_files"("itemId");

-- CreateIndex
CREATE INDEX "stored_files_driveId_idx" ON "stored_files"("driveId");

-- CreateIndex
CREATE INDEX "stored_files_uploadedById_idx" ON "stored_files"("uploadedById");

-- CreateIndex
CREATE INDEX "stored_files_createdAt_idx" ON "stored_files"("createdAt");

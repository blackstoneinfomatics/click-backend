-- AlterTable
ALTER TABLE "stored_files" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "stored_files_deletedAt_idx" ON "stored_files"("deletedAt");

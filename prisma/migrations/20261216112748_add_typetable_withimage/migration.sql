/*
  Warnings:

  - A unique constraint covering the columns `[image_file_id]` on the table `vehicle_types` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "vehicle_types" ADD COLUMN     "image_file_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_types_image_file_id_key" ON "vehicle_types"("image_file_id");

-- AddForeignKey
ALTER TABLE "vehicle_types" ADD CONSTRAINT "vehicle_types_image_file_id_fkey" FOREIGN KEY ("image_file_id") REFERENCES "stored_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

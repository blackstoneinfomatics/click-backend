-- CreateEnum
CREATE TYPE "vehicle_owner_type" AS ENUM ('DRIVER', 'COMPANY');

-- CreateEnum
CREATE TYPE "vehicle_approval_status" AS ENUM ('NOT_REQUIRED', 'PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "vehicle_status" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateTable
CREATE TABLE "vehicles" (
    "id" UUID NOT NULL,
    "vehicle_model_id" UUID NOT NULL,
    "registration_number" VARCHAR(20) NOT NULL,
    "manufacturing_year" INTEGER NOT NULL,
    "color" VARCHAR(50) NOT NULL,
    "owner_type" "vehicle_owner_type" NOT NULL,
    "owner_user_id" UUID,
    "approval_status" "vehicle_approval_status" NOT NULL DEFAULT 'PENDING',
    "status" "vehicle_status" NOT NULL DEFAULT 'ACTIVE',
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vehicles_registration_number_key" ON "vehicles"("registration_number");

-- CreateIndex
CREATE INDEX "vehicles_vehicle_model_id_idx" ON "vehicles"("vehicle_model_id");

-- CreateIndex
CREATE INDEX "vehicles_owner_type_owner_user_id_idx" ON "vehicles"("owner_type", "owner_user_id");

-- CreateIndex
CREATE INDEX "vehicles_approval_status_idx" ON "vehicles"("approval_status");

-- CreateIndex
CREATE INDEX "vehicles_status_deleted_at_idx" ON "vehicles"("status", "deleted_at");

-- CreateIndex
CREATE INDEX "vehicles_created_at_idx" ON "vehicles"("created_at");

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_vehicle_model_id_fkey" FOREIGN KEY ("vehicle_model_id") REFERENCES "vehicle_models"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

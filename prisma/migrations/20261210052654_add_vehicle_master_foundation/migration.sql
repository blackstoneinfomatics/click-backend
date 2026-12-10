-- CreateEnum
CREATE TYPE "vehicle_master_status" AS ENUM ('ACTIVE', 'INACTIVE');

-- DropIndex
DROP INDEX "service_areas_boundary_gix";

-- CreateTable
CREATE TABLE "vehicle_types" (
    "id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "description" VARCHAR(500),
    "passenger_capacity" INTEGER NOT NULL,
    "status" "vehicle_master_status" NOT NULL DEFAULT 'INACTIVE',
    "created_by_id" UUID,
    "updated_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "vehicle_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_makes" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "description" VARCHAR(500),
    "status" "vehicle_master_status" NOT NULL DEFAULT 'INACTIVE',
    "created_by_id" UUID,
    "updated_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "vehicle_makes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_models" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "description" VARCHAR(500),
    "status" "vehicle_master_status" NOT NULL DEFAULT 'INACTIVE',
    "vehicle_type_id" UUID NOT NULL,
    "vehicle_make_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "vehicle_models_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_types_name_key" ON "vehicle_types"("name");

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_types_code_key" ON "vehicle_types"("code");

-- CreateIndex
CREATE INDEX "vehicle_types_status_deleted_at_idx" ON "vehicle_types"("status", "deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_makes_name_key" ON "vehicle_makes"("name");

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_makes_code_key" ON "vehicle_makes"("code");

-- CreateIndex
CREATE INDEX "vehicle_makes_status_deleted_at_idx" ON "vehicle_makes"("status", "deleted_at");

-- CreateIndex
CREATE INDEX "vehicle_models_vehicle_type_id_status_idx" ON "vehicle_models"("vehicle_type_id", "status");

-- CreateIndex
CREATE INDEX "vehicle_models_status_deleted_at_idx" ON "vehicle_models"("status", "deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_models_vehicle_make_id_name_key" ON "vehicle_models"("vehicle_make_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_models_vehicle_make_id_code_key" ON "vehicle_models"("vehicle_make_id", "code");

-- AddForeignKey
ALTER TABLE "vehicle_models" ADD CONSTRAINT "vehicle_models_vehicle_type_id_fkey" FOREIGN KEY ("vehicle_type_id") REFERENCES "vehicle_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_models" ADD CONSTRAINT "vehicle_models_vehicle_make_id_fkey" FOREIGN KEY ("vehicle_make_id") REFERENCES "vehicle_makes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

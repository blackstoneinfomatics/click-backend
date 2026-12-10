-- CreateTable
CREATE TABLE "vehicle_document_types" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "code" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "isMandatory" BOOLEAN NOT NULL DEFAULT true,
    "requiresExpiry" BOOLEAN NOT NULL DEFAULT false,
    "status" "vehicle_master_status" NOT NULL DEFAULT 'ACTIVE',
    "createdById" UUID NOT NULL,
    "updatedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "vehicle_document_types_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_document_types_name_key" ON "vehicle_document_types"("name");

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_document_types_code_key" ON "vehicle_document_types"("code");

-- CreateIndex
CREATE INDEX "vehicle_document_types_status_idx" ON "vehicle_document_types"("status");

-- CreateIndex
CREATE INDEX "vehicle_document_types_deletedAt_idx" ON "vehicle_document_types"("deletedAt");

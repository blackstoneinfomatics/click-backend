-- Create audit enums
CREATE TYPE "audit_action" AS ENUM (
    'CREATE', 'UPDATE', 'DELETE', 'ACTIVATE', 'DEACTIVATE',
    'APPROVE', 'REJECT', 'SUSPEND', 'RESTORE', 'LOGIN',
    'LOGOUT', 'PERMISSION_CHANGE'
);

CREATE TYPE "audit_status" AS ENUM ('SUCCESS', 'FAILURE');

-- Create admin audit logs
CREATE TABLE "admin_audit_logs" (
    "id" UUID NOT NULL,
    "adminId" UUID NOT NULL,
    "module" VARCHAR(50) NOT NULL,
    "entity" VARCHAR(100) NOT NULL,
    "entityId" VARCHAR(100),
    "action" "audit_action" NOT NULL,
    "status" "audit_status" NOT NULL DEFAULT 'SUCCESS',
    "oldValues" JSONB,
    "newValues" JSONB,
    "description" VARCHAR(500),
    "ipAddress" VARCHAR(45),
    "userAgent" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id")
);

-- Admin audit indexes
CREATE INDEX "admin_audit_logs_adminId_createdAt_idx"
ON "admin_audit_logs"("adminId", "createdAt");

CREATE INDEX "admin_audit_logs_module_entityId_idx"
ON "admin_audit_logs"("module", "entityId");

CREATE INDEX "admin_audit_logs_action_createdAt_idx"
ON "admin_audit_logs"("action", "createdAt");

-- Missing service area indexes
CREATE INDEX "service_areas_city_stateCode_countryCode_idx"
ON "service_areas"("city", "stateCode", "countryCode");

CREATE INDEX "service_areas_status_deletedAt_idx"
ON "service_areas"("status", "deletedAt");

-- Add service area enums
ALTER TYPE "service_area_status" ADD VALUE IF NOT EXISTS 'ARCHIVED';

CREATE TYPE "service_area_day" AS ENUM (
  'MONDAY', 'TUESDAY', 'WEDNESDAY',
  'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'
);

CREATE TYPE "service_area_override_type" AS ENUM ('CLOSED', 'OPEN');

CREATE TYPE "service_area_override_source" AS ENUM ('SCHEDULED', 'EMERGENCY');

-- Update existing service areas
ALTER TABLE "service_areas"
ADD COLUMN "code" VARCHAR(30),
ADD COLUMN "country" VARCHAR(100),
ADD COLUMN "countryCode" VARCHAR(2),
ADD COLUMN "state" VARCHAR(100),
ADD COLUMN "stateCode" VARCHAR(10),
ADD COLUMN "city" VARCHAR(100),
ADD COLUMN "timezone" VARCHAR(100),
ADD COLUMN "is24x7" BOOLEAN NOT NULL DEFAULT TRUE,
ADD COLUMN "createdById" UUID,
ADD COLUMN "updatedById" UUID,
ADD COLUMN "deletedAt" TIMESTAMPTZ(6);

-- Make required fields mandatory
ALTER TABLE "service_areas"
ALTER COLUMN "code" SET NOT NULL,
ALTER COLUMN "country" SET NOT NULL,
ALTER COLUMN "countryCode" SET NOT NULL,
ALTER COLUMN "state" SET NOT NULL,
ALTER COLUMN "stateCode" SET NOT NULL,
ALTER COLUMN "city" SET NOT NULL,
ALTER COLUMN "timezone" SET NOT NULL;
ALTER TABLE "service_areas"
ALTER COLUMN "status" SET DEFAULT 'INACTIVE';

-- Unique service area code
CREATE UNIQUE INDEX "service_areas_code_key"
ON "service_areas" ("code");

CREATE TABLE "service_area_operating_hours" (
    "id" UUID NOT NULL,
    "serviceAreaId" UUID NOT NULL,
    "dayOfWeek" "service_area_day" NOT NULL,
    "isClosed" BOOLEAN NOT NULL DEFAULT false,
    "openTime" TIME(0),
    "closeTime" TIME(0),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "service_area_operating_hours_pkey"
    PRIMARY KEY ("id"),

    CONSTRAINT "service_area_operating_hours_serviceAreaId_fkey"
    FOREIGN KEY ("serviceAreaId")
    REFERENCES "service_areas" ("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "service_area_operating_hours_serviceAreaId_dayOfWeek_key"
ON "service_area_operating_hours" ("serviceAreaId", "dayOfWeek");

CREATE TABLE "service_area_overrides" (
    "id" UUID NOT NULL,
    "serviceAreaId" UUID NOT NULL,
    "type" "service_area_override_type" NOT NULL,
    "source" "service_area_override_source" NOT NULL,
    "startsAt" TIMESTAMPTZ(6) NOT NULL,
    "endsAt" TIMESTAMPTZ(6),
    "reason" VARCHAR(500),
    "createdById" UUID,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "service_area_overrides_pkey"
    PRIMARY KEY ("id"),

    CONSTRAINT "service_area_overrides_serviceAreaId_fkey"
    FOREIGN KEY ("serviceAreaId")
    REFERENCES "service_areas" ("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT "service_area_overrides_valid_dates_chk"
    CHECK ("endsAt" IS NULL OR "endsAt" > "startsAt")
);

CREATE INDEX "service_area_overrides_serviceAreaId_startsAt_endsAt_idx"
ON "service_area_overrides" ("serviceAreaId", "startsAt", "endsAt");

CREATE TABLE "service_area_boundary_history" (
    "id" UUID NOT NULL,
    "serviceAreaId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "boundaryGeoJson" JSONB NOT NULL,
    "changeReason" VARCHAR(500),
    "changedById" UUID,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_area_boundary_history_pkey"
    PRIMARY KEY ("id"),

    CONSTRAINT "service_area_boundary_history_serviceAreaId_fkey"
    FOREIGN KEY ("serviceAreaId")
    REFERENCES "service_areas" ("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "service_area_boundary_history_serviceAreaId_version_key"
ON "service_area_boundary_history" ("serviceAreaId", "version");

CREATE INDEX "service_area_boundary_history_serviceAreaId_createdAt_idx"
ON "service_area_boundary_history" ("serviceAreaId", "createdAt");
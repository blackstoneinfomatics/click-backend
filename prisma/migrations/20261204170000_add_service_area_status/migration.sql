
CREATE TYPE "service_area_status" AS ENUM (
    'ACTIVE',
    'INACTIVE'
);

ALTER TABLE "service_areas"
ADD COLUMN "status" "service_area_status"
NOT NULL DEFAULT 'ACTIVE';

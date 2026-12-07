-- CreateTable
CREATE TABLE "service_areas" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "boundary" geometry(MultiPolygon, 4326) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "service_areas_pkey" PRIMARY KEY ("id")
);
-- Create spatial index
CREATE INDEX "service_areas_boundary_gix"
ON "service_areas"
USING GIST ("boundary");
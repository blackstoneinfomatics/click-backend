-- CreateEnum
CREATE TYPE "driver_category" AS ENUM ('SUBSCRIPTION_DRIVER', 'COMPANY_DRIVER');

-- CreateEnum
CREATE TYPE "driver_employment_type" AS ENUM ('FULL_TIME', 'PART_TIME', 'INDEPENDENT_CONTRACTOR');

-- CreateEnum
CREATE TYPE "driver_onboarding_source" AS ENUM ('ADMIN', 'SELF_REGISTERED');

-- CreateEnum
CREATE TYPE "driver_onboarding_status" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'ACTION_REQUIRED', 'UNDER_REVIEW', 'COMPLETED', 'REJECTED');

-- CreateEnum
CREATE TYPE "driver_approval_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "driver_operational_status" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'DEACTIVATED');

-- CreateEnum
CREATE TYPE "driver_eligibility_status" AS ENUM ('PENDING', 'ELIGIBLE', 'INELIGIBLE', 'RESTRICTED');

-- CreateTable
CREATE TABLE "driver_profiles" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "driverCategory" "driver_category" NOT NULL,
    "employmentType" "driver_employment_type" NOT NULL,
    "onboardingSource" "driver_onboarding_source" NOT NULL,
    "employeeCode" TEXT,
    "onboardingStatus" "driver_onboarding_status" NOT NULL DEFAULT 'NOT_STARTED',
    "approvalStatus" "driver_approval_status" NOT NULL DEFAULT 'PENDING',
    "operationalStatus" "driver_operational_status" NOT NULL DEFAULT 'INACTIVE',
    "eligibilityStatus" "driver_eligibility_status" NOT NULL DEFAULT 'PENDING',
    "onboardingCompletedAt" TIMESTAMP(3),
    "approvedAt" TIMESTAMP(3),
    "approvedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "driver_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "driver_profiles_userId_key" ON "driver_profiles"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "driver_profiles_employeeCode_key" ON "driver_profiles"("employeeCode");

-- CreateIndex
CREATE INDEX "driver_profiles_driverCategory_idx" ON "driver_profiles"("driverCategory");

-- CreateIndex
CREATE INDEX "driver_profiles_onboardingStatus_idx" ON "driver_profiles"("onboardingStatus");

-- CreateIndex
CREATE INDEX "driver_profiles_approvalStatus_idx" ON "driver_profiles"("approvalStatus");

-- CreateIndex
CREATE INDEX "driver_profiles_operationalStatus_idx" ON "driver_profiles"("operationalStatus");

-- CreateIndex
CREATE INDEX "driver_profiles_eligibilityStatus_idx" ON "driver_profiles"("eligibilityStatus");

-- CreateIndex
CREATE INDEX "driver_profiles_driverCategory_operationalStatus_idx" ON "driver_profiles"("driverCategory", "operationalStatus");

-- AddForeignKey
ALTER TABLE "driver_profiles" ADD CONSTRAINT "driver_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "driver_profiles" ADD CONSTRAINT "driver_profiles_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

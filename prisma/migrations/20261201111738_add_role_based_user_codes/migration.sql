
-- Create independent sequences
CREATE SEQUENCE IF NOT EXISTS admin_user_code_seq START 1;
CREATE SEQUENCE IF NOT EXISTS rider_user_code_seq START 1;
CREATE SEQUENCE IF NOT EXISTS driver_user_code_seq START 1;
CREATE SEQUENCE IF NOT EXISTS user_code_seq START 1;

-- Add nullable column first
ALTER TABLE "users"
ADD COLUMN "user_code" TEXT;

-- Assign codes to existing users
UPDATE "users" u
SET "user_code" = CASE
  WHEN EXISTS (
    SELECT 1
    FROM "user_roles" ur
    JOIN "roles" r ON r.id = ur."roleId"
    WHERE ur."userId" = u.id
      AND r.code = 'SUPER_ADMIN'
      AND ur."isActive" = true
      AND ur."revokedAt" IS NULL
  )
  THEN 'ADM' || LPAD(nextval('admin_user_code_seq')::TEXT, 4, '0')

  WHEN EXISTS (
    SELECT 1
    FROM "user_roles" ur
    JOIN "roles" r ON r.id = ur."roleId"
    WHERE ur."userId" = u.id
      AND r.code = 'RIDER'
      AND ur."isActive" = true
      AND ur."revokedAt" IS NULL
  )
  THEN 'RID' || LPAD(nextval('rider_user_code_seq')::TEXT, 4, '0')

  WHEN EXISTS (
    SELECT 1
    FROM "user_roles" ur
    JOIN "roles" r ON r.id = ur."roleId"
    WHERE ur."userId" = u.id
      AND r.code = 'DRIVER'
      AND ur."isActive" = true
      AND ur."revokedAt" IS NULL
  )
  THEN 'DRV' || LPAD(nextval('driver_user_code_seq')::TEXT, 4, '0')

  ELSE 'USR' || REPLACE(u.id::TEXT, '-', '')
END;

-- Make column mandatory
ALTER TABLE "users"
ALTER COLUMN "user_code" SET NOT NULL;

-- Add unique constraint
CREATE UNIQUE INDEX "users_user_code_key"
ON "users"("user_code");

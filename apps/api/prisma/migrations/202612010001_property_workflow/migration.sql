-- Preserve existing rental listings and customer preferences as monthly rentals.
ALTER TYPE "DealType" RENAME VALUE 'LEASE' TO 'MONTHLY';
ALTER TYPE "DealType" ADD VALUE 'JEONSE';
ALTER TYPE "DealType" ADD VALUE 'SHORT_TERM';
ALTER TYPE "DealType" ADD VALUE 'YEARLY';
ALTER TABLE "Property"
  ALTER COLUMN "latitude" DROP NOT NULL,
  ALTER COLUMN "longitude" DROP NOT NULL,
  ADD COLUMN "contractArea" DECIMAL(12,2),
  ADD COLUMN "managementFee" DECIMAL(18,0) NOT NULL DEFAULT 0,
  ADD COLUMN "direction" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "landlordName" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "landlordPhone" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "tenantName" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "tenantPhone" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "listedByTenant" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "expiryDate" TEXT,
  ADD COLUMN "buildingKey" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "detailAddress" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "commonPassword" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "unitPassword" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "insuranceLimit" DECIMAL(18,0),
  ADD COLUMN "advertisingChannels" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Property" ADD CONSTRAINT "Property_contractArea_positive" CHECK ("contractArea" IS NULL OR "contractArea" > 0),
 ADD CONSTRAINT "Property_managementFee_nonnegative" CHECK ("managementFee" >= 0),
 ADD CONSTRAINT "Property_insuranceLimit_nonnegative" CHECK ("insuranceLimit" IS NULL OR "insuranceLimit" >= 0),
 ADD CONSTRAINT "Property_tenant_expiry" CHECK (NOT "listedByTenant" OR "expiryDate" IS NOT NULL);
ALTER TABLE "Contract" ADD COLUMN "coBrokerage" BOOLEAN NOT NULL DEFAULT false,
 ADD COLUMN "insuranceLimit" DECIMAL(18,0),
 ADD CONSTRAINT "Contract_insuranceLimit_nonnegative" CHECK ("insuranceLimit" IS NULL OR "insuranceLimit" >= 0);
CREATE INDEX "Property_officeId_region_idx" ON "Property"("officeId", "region");
CREATE INDEX "Property_officeId_buildingKey_idx" ON "Property"("officeId", "buildingKey");

UPDATE "Property" SET "buildingKey" = regexp_replace(trim("address"), '\s+', ' ', 'g') WHERE "buildingKey" = '';

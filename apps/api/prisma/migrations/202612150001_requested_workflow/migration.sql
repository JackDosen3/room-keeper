ALTER TYPE "ScheduleType" ADD VALUE IF NOT EXISTS 'GENERAL';
ALTER TYPE "ScheduleType" ADD VALUE IF NOT EXISTS 'HOLIDAY';
ALTER TABLE "Property"
  ADD COLUMN "approvalDate" TEXT,
  ADD COLUMN "premium" DECIMAL(18,0) NOT NULL DEFAULT 0,
  ADD COLUMN "parkingSpaces" INTEGER,
  ADD COLUMN "buildingUse" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "coBrokerage" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "photos" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "createdByName" TEXT NOT NULL DEFAULT '';
ALTER TABLE "User"
  ADD COLUMN "baseSalary" DECIMAL(18,0) NOT NULL DEFAULT 0,
  ADD COLUMN "commissionRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN "deductionAmount" DECIMAL(18,0) NOT NULL DEFAULT 0;
ALTER TABLE "Contract" ADD COLUMN "assigneeId" UUID;
-- Historical contracts belong to the current property assignee until explicitly reassigned.
UPDATE "Contract" c SET "assigneeId" = p."assigneeId" FROM "Property" p WHERE c."propertyId" = p.id;
ALTER TABLE "Contract" ALTER COLUMN "assigneeId" SET NOT NULL;
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_officeId_assigneeId_fkey" FOREIGN KEY ("officeId", "assigneeId") REFERENCES "User"("officeId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "Contract_officeId_assigneeId_idx" ON "Contract"("officeId", "assigneeId");
CREATE TABLE "PropertyFavorite" (
  "userId" UUID NOT NULL,
  "propertyId" UUID NOT NULL,
  "officeId" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PropertyFavorite_pkey" PRIMARY KEY ("userId", "propertyId"),
  CONSTRAINT "PropertyFavorite_officeId_userId_fkey" FOREIGN KEY ("officeId", "userId") REFERENCES "User"("officeId", "id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PropertyFavorite_officeId_propertyId_fkey" FOREIGN KEY ("officeId", "propertyId") REFERENCES "Property"("officeId", "id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "AuditLog" (
  "id" UUID NOT NULL,
  "officeId" UUID NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" UUID NOT NULL,
  "entityTitle" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "actorId" UUID NOT NULL,
  "actorName" TEXT NOT NULL,
  "privateToUserId" UUID,
  "changes" JSONB NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AuditLog_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "AuditLog_officeId_createdAt_idx" ON "AuditLog"("officeId", "createdAt");
CREATE INDEX "AuditLog_officeId_entityType_entityId_idx" ON "AuditLog"("officeId", "entityType", "entityId");

ALTER TABLE "Property"
  ADD CONSTRAINT "Property_premium_nonnegative" CHECK ("premium" >= 0),
  ADD CONSTRAINT "Property_parkingSpaces_nonnegative" CHECK ("parkingSpaces" IS NULL OR "parkingSpaces" >= 0);
ALTER TABLE "User"
  ADD CONSTRAINT "User_baseSalary_nonnegative" CHECK ("baseSalary" >= 0),
  ADD CONSTRAINT "User_deductionAmount_nonnegative" CHECK ("deductionAmount" >= 0),
  ADD CONSTRAINT "User_commissionRate_range" CHECK ("commissionRate" BETWEEN 0 AND 100);

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('MASTER', 'AGENT', 'INTERN');

-- CreateEnum
CREATE TYPE "Category" AS ENUM ('BUILDING', 'RETAIL', 'LAND', 'HOUSE', 'FACTORY', 'WAREHOUSE');

-- CreateEnum
CREATE TYPE "DealType" AS ENUM ('SALE', 'LEASE');

-- CreateEnum
CREATE TYPE "PropertyStatus" AS ENUM ('VACANT', 'NEGOTIATING', 'COMPLETED');

-- CreateEnum
CREATE TYPE "CustomerType" AS ENUM ('LANDLORD', 'TENANT', 'SELLER', 'BUYER');

-- CreateEnum
CREATE TYPE "ContractStage" AS ENUM ('PRELIMINARY', 'SIGNED', 'INTERIM', 'COMPLETED');

-- CreateEnum
CREATE TYPE "ScheduleType" AS ENUM ('MEETING', 'CONTRACT', 'BALANCE', 'EXPIRY');

-- CreateTable
CREATE TABLE "Office" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Office_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "officeId" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'AGENT',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Property" (
    "id" UUID NOT NULL,
    "officeId" UUID NOT NULL,
    "assigneeId" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "category" "Category" NOT NULL,
    "dealType" "DealType" NOT NULL,
    "status" "PropertyStatus" NOT NULL DEFAULT 'VACANT',
    "address" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "latitude" DECIMAL(9,6) NOT NULL,
    "longitude" DECIMAL(9,6) NOT NULL,
    "area" DECIMAL(12,2) NOT NULL,
    "floor" INTEGER,
    "totalFloors" INTEGER,
    "price" DECIMAL(18,0) NOT NULL DEFAULT 0,
    "deposit" DECIMAL(18,0) NOT NULL DEFAULT 0,
    "monthlyRent" DECIMAL(18,0) NOT NULL DEFAULT 0,
    "description" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Property_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Customer" (
    "id" UUID NOT NULL,
    "officeId" UUID NOT NULL,
    "assigneeId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "type" "CustomerType" NOT NULL,
    "regions" TEXT[],
    "categories" "Category"[],
    "dealType" "DealType",
    "budgetMin" DECIMAL(18,0),
    "budgetMax" DECIMAL(18,0),
    "depositMax" DECIMAL(18,0),
    "rentMax" DECIMAL(18,0),
    "areaMin" DECIMAL(12,2),
    "areaMax" DECIMAL(12,2),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Consultation" (
    "id" UUID NOT NULL,
    "customerId" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "authorName" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Consultation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contract" (
    "id" UUID NOT NULL,
    "officeId" UUID NOT NULL,
    "propertyId" UUID NOT NULL,
    "customerId" UUID NOT NULL,
    "stage" "ContractStage" NOT NULL DEFAULT 'PRELIMINARY',
    "amount" DECIMAL(18,0) NOT NULL,
    "commission" DECIMAL(18,0) NOT NULL,
    "signedAt" TIMESTAMPTZ(3),
    "balanceAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Contract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContractHistory" (
    "id" UUID NOT NULL,
    "contractId" UUID NOT NULL,
    "fromStage" "ContractStage",
    "toStage" "ContractStage" NOT NULL,
    "actorName" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContractHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Document" (
    "id" UUID NOT NULL,
    "contractId" UUID NOT NULL,
    "originalName" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Schedule" (
    "id" UUID NOT NULL,
    "officeId" UUID NOT NULL,
    "assigneeId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "type" "ScheduleType" NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "reminderMinutes" INTEGER NOT NULL DEFAULT 30,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Schedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Task" (
    "id" UUID NOT NULL,
    "officeId" UUID NOT NULL,
    "assigneeId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "dueAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Revenue" (
    "id" UUID NOT NULL,
    "officeId" UUID NOT NULL,
    "contractId" UUID NOT NULL,
    "amount" DECIMAL(18,0) NOT NULL,
    "receivedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Revenue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_officeId_id_key" ON "User"("officeId", "id");

-- CreateIndex
CREATE INDEX "Property_officeId_status_latitude_longitude_idx" ON "Property"("officeId", "status", "latitude", "longitude");

-- CreateIndex
CREATE INDEX "Property_officeId_createdAt_idx" ON "Property"("officeId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Property_officeId_id_key" ON "Property"("officeId", "id");

-- CreateIndex
CREATE INDEX "Customer_officeId_createdAt_idx" ON "Customer"("officeId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_officeId_id_key" ON "Customer"("officeId", "id");

-- CreateIndex
CREATE INDEX "Contract_officeId_stage_idx" ON "Contract"("officeId", "stage");

-- CreateIndex
CREATE UNIQUE INDEX "Contract_officeId_id_key" ON "Contract"("officeId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Document_storageKey_key" ON "Document"("storageKey");

-- CreateIndex
CREATE INDEX "Schedule_officeId_startsAt_idx" ON "Schedule"("officeId", "startsAt");

-- CreateIndex
CREATE INDEX "Task_officeId_dueAt_idx" ON "Task"("officeId", "dueAt");

-- CreateIndex
CREATE UNIQUE INDEX "Revenue_contractId_key" ON "Revenue"("contractId");

-- CreateIndex
CREATE INDEX "Revenue_officeId_receivedAt_idx" ON "Revenue"("officeId", "receivedAt");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_officeId_assigneeId_fkey" FOREIGN KEY ("officeId", "assigneeId") REFERENCES "User"("officeId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_officeId_assigneeId_fkey" FOREIGN KEY ("officeId", "assigneeId") REFERENCES "User"("officeId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Consultation" ADD CONSTRAINT "Consultation_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_officeId_propertyId_fkey" FOREIGN KEY ("officeId", "propertyId") REFERENCES "Property"("officeId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_officeId_customerId_fkey" FOREIGN KEY ("officeId", "customerId") REFERENCES "Customer"("officeId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContractHistory" ADD CONSTRAINT "ContractHistory_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_officeId_assigneeId_fkey" FOREIGN KEY ("officeId", "assigneeId") REFERENCES "User"("officeId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_officeId_assigneeId_fkey" FOREIGN KEY ("officeId", "assigneeId") REFERENCES "User"("officeId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Revenue" ADD CONSTRAINT "Revenue_officeId_fkey" FOREIGN KEY ("officeId") REFERENCES "Office"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Revenue" ADD CONSTRAINT "Revenue_officeId_contractId_fkey" FOREIGN KEY ("officeId", "contractId") REFERENCES "Contract"("officeId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Domain invariants not expressible in Prisma schema.
ALTER TABLE "Property" ADD CONSTRAINT "Property_coordinates_check" CHECK (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180);
ALTER TABLE "Property" ADD CONSTRAINT "Property_amounts_check" CHECK (area > 0 AND price >= 0 AND deposit >= 0 AND "monthlyRent" >= 0);
ALTER TABLE "Property" ADD CONSTRAINT "Property_floors_check" CHECK ((floor IS NULL OR floor BETWEEN -20 AND 200) AND ("totalFloors" IS NULL OR "totalFloors" BETWEEN 1 AND 200));
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_budget_check" CHECK (("budgetMin" IS NULL OR "budgetMin" >= 0) AND ("budgetMax" IS NULL OR "budgetMax" >= 0) AND ("budgetMin" IS NULL OR "budgetMax" IS NULL OR "budgetMin" <= "budgetMax") AND ("depositMax" IS NULL OR "depositMax" >= 0) AND ("rentMax" IS NULL OR "rentMax" >= 0));
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_area_check" CHECK (("areaMin" IS NULL OR "areaMin" >= 0) AND ("areaMax" IS NULL OR "areaMax" >= 0) AND ("areaMin" IS NULL OR "areaMax" IS NULL OR "areaMin" <= "areaMax"));
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_amounts_check" CHECK (amount >= 0 AND commission >= 0);
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_time_check" CHECK ("endsAt" > "startsAt" AND "reminderMinutes" BETWEEN 0 AND 10080);
ALTER TABLE "Revenue" ADD CONSTRAINT "Revenue_amount_check" CHECK (amount >= 0);
ALTER TABLE "Document" ADD CONSTRAINT "Document_size_check" CHECK (size > 0 AND size <= 10485760);
CREATE UNIQUE INDEX "Contract_one_active_per_property" ON "Contract"("propertyId") WHERE stage <> 'COMPLETED';

-- 2026-12-01 workflow expansion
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

-- 2026-12-15 requested workflow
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

-- 2026-12-15 property facilities
-- Unknown existing values remain NULL rather than being inferred as zero/false.
ALTER TABLE "Property"
  ADD COLUMN "roomCount" INTEGER,
  ADD COLUMN "bathroomCount" INTEGER,
  ADD COLUMN "bathroomType" TEXT,
  ADD COLUMN "isIllegalBuilding" BOOLEAN,
  ADD CONSTRAINT "Property_roomCount_range" CHECK ("roomCount" IS NULL OR "roomCount" BETWEEN 0 AND 100000),
  ADD CONSTRAINT "Property_bathroomCount_range" CHECK ("bathroomCount" IS NULL OR "bathroomCount" BETWEEN 0 AND 100000),
  ADD CONSTRAINT "Property_bathroomType_allowed" CHECK ("bathroomType" IS NULL OR "bathroomType" IN ('SHARED', 'SEPARATE'));

-- 2026-12-15 property listing details
ALTER TABLE "Property"
  ADD COLUMN "vatType" TEXT,
  ADD COLUMN "parkingAvailable" BOOLEAN,
  ADD COLUMN "landlordCarrier" VARCHAR(50) NOT NULL DEFAULT '',
  ADD COLUMN "specialNotes" VARCHAR(2000) NOT NULL DEFAULT '',
  ADD COLUMN "coBrokerageNotes" VARCHAR(1000) NOT NULL DEFAULT '',
  ADD CONSTRAINT "Property_vatType_allowed"
    CHECK ("vatType" IN ('INCLUDED', 'SEPARATE', 'NONE'));

-- Leave availability unknown when the original listing had no parking count.
UPDATE "Property"
SET "parkingAvailable" = ("parkingSpaces" > 0)
WHERE "parkingSpaces" IS NOT NULL;

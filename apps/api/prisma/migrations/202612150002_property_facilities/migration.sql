-- Unknown existing values remain NULL rather than being inferred as zero/false.
ALTER TABLE "Property"
  ADD COLUMN "roomCount" INTEGER,
  ADD COLUMN "bathroomCount" INTEGER,
  ADD COLUMN "bathroomType" TEXT,
  ADD COLUMN "isIllegalBuilding" BOOLEAN,
  ADD CONSTRAINT "Property_roomCount_range" CHECK ("roomCount" IS NULL OR "roomCount" BETWEEN 0 AND 100000),
  ADD CONSTRAINT "Property_bathroomCount_range" CHECK ("bathroomCount" IS NULL OR "bathroomCount" BETWEEN 0 AND 100000),
  ADD CONSTRAINT "Property_bathroomType_allowed" CHECK ("bathroomType" IS NULL OR "bathroomType" IN ('SHARED', 'SEPARATE'));

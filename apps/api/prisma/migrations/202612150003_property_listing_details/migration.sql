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

-- Entity-validated profiles (R3): validation state on Person.
CREATE TYPE "ValidationStatus" AS ENUM ('UNVERIFIED', 'VERIFIED', 'NEEDS_UPDATE');

ALTER TABLE "Person"
  ADD COLUMN "validationStatus" "ValidationStatus" NOT NULL DEFAULT 'UNVERIFIED',
  ADD COLUMN "validatedById" TEXT,
  ADD COLUMN "validatedByEntityId" TEXT,
  ADD COLUMN "validatedAt" TIMESTAMP(3);

CREATE INDEX "Person_validationStatus_idx" ON "Person"("validationStatus");

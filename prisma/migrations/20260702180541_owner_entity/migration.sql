-- NOTE: Prisma auto-generated `ALTER COLUMN "searchVector" DROP DEFAULT` lines
-- (it can't see searchVector is a GENERATED column). Removed by hand; the
-- generated columns are unchanged.

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN "ownerEntityId" TEXT;

-- AlterTable
ALTER TABLE "Person" ADD COLUMN "ownerEntityId" TEXT;

-- Backfill ownership from the creating user's entity.
UPDATE "Organization" o
SET "ownerEntityId" = u."qfEntityId"
FROM "User" u
WHERE u.id = o."createdById" AND o."ownerEntityId" IS NULL;

UPDATE "Person" p
SET "ownerEntityId" = u."qfEntityId"
FROM "User" u
WHERE u.id = p."createdById" AND p."ownerEntityId" IS NULL;

-- CreateIndex
CREATE INDEX "Organization_ownerEntityId_idx" ON "Organization"("ownerEntityId");

-- CreateIndex
CREATE INDEX "Person_ownerEntityId_idx" ON "Person"("ownerEntityId");

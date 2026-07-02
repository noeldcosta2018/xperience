-- NOTE: Prisma auto-generated `ALTER COLUMN "searchVector" DROP DEFAULT` lines
-- for Person/Organization (it can't see they're GENERATED columns). Removed by
-- hand; the generated columns are unchanged.

-- AlterTable
ALTER TABLE "ImportBatch" ADD COLUMN     "headers" TEXT[],
ADD COLUMN     "mapping" JSONB,
ADD COLUMN     "mimeType" TEXT,
ADD COLUMN     "rawFile" BYTEA;

-- AlterTable
ALTER TABLE "ImportRow" ADD COLUMN     "error" TEXT;

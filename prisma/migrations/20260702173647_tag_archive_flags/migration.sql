-- NOTE: Prisma auto-generated two spurious `ALTER COLUMN "searchVector" DROP
-- DEFAULT` lines here because it can't see that searchVector is a GENERATED
-- column. Those were removed by hand; the generated columns are unchanged.

-- AlterTable
ALTER TABLE "Tag" ADD COLUMN     "archived" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "TagCategory" ADD COLUMN     "archived" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable: QFEntity can represent an Organization, and one entity is the main (QF).
ALTER TABLE "QFEntity" ADD COLUMN "isMain" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "QFEntity" ADD COLUMN "organizationId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "QFEntity_organizationId_key" ON "QFEntity"("organizationId");

-- AddForeignKey
ALTER TABLE "QFEntity" ADD CONSTRAINT "QFEntity_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateEnum
CREATE TYPE "ExpertRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'DECLINED');

-- CreateTable
CREATE TABLE "ExpertRequest" (
    "id" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "status" "ExpertRequestStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExpertRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExpertRequest_entityId_idx" ON "ExpertRequest"("entityId");

-- CreateIndex
CREATE INDEX "ExpertRequest_personId_idx" ON "ExpertRequest"("personId");

-- CreateIndex
CREATE INDEX "ExpertRequest_status_idx" ON "ExpertRequest"("status");

-- AddForeignKey
ALTER TABLE "ExpertRequest" ADD CONSTRAINT "ExpertRequest_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpertRequest" ADD CONSTRAINT "ExpertRequest_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "QFEntity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

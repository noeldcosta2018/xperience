-- CreateTable
CREATE TABLE "PersonEntity" (
    "personId" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PersonEntity_pkey" PRIMARY KEY ("personId","entityId")
);

-- CreateIndex
CREATE INDEX "PersonEntity_entityId_idx" ON "PersonEntity"("entityId");

-- AddForeignKey
ALTER TABLE "PersonEntity" ADD CONSTRAINT "PersonEntity_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonEntity" ADD CONSTRAINT "PersonEntity_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "QFEntity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

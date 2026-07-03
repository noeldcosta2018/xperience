-- AlterTable
ALTER TABLE "Person" ADD COLUMN     "engagementCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "openToEngage" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "publicationCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Publication" (
    "id" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "venue" TEXT,
    "year" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Publication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InferredSkill" (
    "id" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "confidence" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InferredSkill_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Publication_personId_idx" ON "Publication"("personId");

-- CreateIndex
CREATE INDEX "InferredSkill_personId_idx" ON "InferredSkill"("personId");

-- CreateIndex
CREATE UNIQUE INDEX "InferredSkill_personId_name_key" ON "InferredSkill"("personId", "name");

-- AddForeignKey
ALTER TABLE "Publication" ADD CONSTRAINT "Publication_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InferredSkill" ADD CONSTRAINT "InferredSkill_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Talent marketplace (R4) + succession appointment workflow.
CREATE TYPE "OpportunityType" AS ENUM ('GIG', 'PROJECT', 'MENTORING', 'ADVISORY');
CREATE TYPE "OpportunityStatus" AS ENUM ('OPEN', 'CLOSED', 'FILLED');
CREATE TYPE "OpportunityMatchStatus" AS ENUM ('SUGGESTED', 'SHORTLISTED', 'CONTACTED', 'PLACED', 'DECLINED');

-- Appointment stamps on succession mappings.
ALTER TABLE "PositionMapping"
  ADD COLUMN "appointedAt" TIMESTAMP(3),
  ADD COLUMN "appointedById" TEXT;

CREATE TABLE "Opportunity" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "type" "OpportunityType" NOT NULL,
  "description" TEXT,
  "commitment" TEXT,
  "qfEntityId" TEXT NOT NULL,
  "status" "OpportunityStatus" NOT NULL DEFAULT 'OPEN',
  "startDate" DATE,
  "endDate" DATE,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "Opportunity_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Opportunity_qfEntityId_idx" ON "Opportunity"("qfEntityId");
CREATE INDEX "Opportunity_status_idx" ON "Opportunity"("status");
CREATE INDEX "Opportunity_type_idx" ON "Opportunity"("type");
CREATE INDEX "Opportunity_deletedAt_idx" ON "Opportunity"("deletedAt");

CREATE TABLE "OpportunityExpertise" (
  "id" TEXT NOT NULL,
  "opportunityId" TEXT NOT NULL,
  "expertiseId" TEXT NOT NULL,
  CONSTRAINT "OpportunityExpertise_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "OpportunityExpertise_opportunityId_expertiseId_key" ON "OpportunityExpertise"("opportunityId", "expertiseId");
CREATE INDEX "OpportunityExpertise_expertiseId_idx" ON "OpportunityExpertise"("expertiseId");

CREATE TABLE "OpportunityMatch" (
  "id" TEXT NOT NULL,
  "opportunityId" TEXT NOT NULL,
  "personId" TEXT NOT NULL,
  "score" INTEGER NOT NULL DEFAULT 0,
  "rationale" TEXT,
  "status" "OpportunityMatchStatus" NOT NULL DEFAULT 'SUGGESTED',
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "OpportunityMatch_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "OpportunityMatch_opportunityId_personId_key" ON "OpportunityMatch"("opportunityId", "personId");
CREATE INDEX "OpportunityMatch_opportunityId_idx" ON "OpportunityMatch"("opportunityId");
CREATE INDEX "OpportunityMatch_personId_idx" ON "OpportunityMatch"("personId");
CREATE INDEX "OpportunityMatch_status_idx" ON "OpportunityMatch"("status");

ALTER TABLE "Opportunity" ADD CONSTRAINT "Opportunity_qfEntityId_fkey" FOREIGN KEY ("qfEntityId") REFERENCES "QFEntity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "OpportunityExpertise" ADD CONSTRAINT "OpportunityExpertise_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OpportunityExpertise" ADD CONSTRAINT "OpportunityExpertise_expertiseId_fkey" FOREIGN KEY ("expertiseId") REFERENCES "Expertise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "OpportunityMatch" ADD CONSTRAINT "OpportunityMatch_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OpportunityMatch" ADD CONSTRAINT "OpportunityMatch_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

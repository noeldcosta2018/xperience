-- CreateEnum
CREATE TYPE "WorkflowSubjectType" AS ENUM ('EXPERT_REQUEST', 'PERSON', 'ORGANIZATION', 'POSITION', 'TASK', 'GENERIC');

-- CreateEnum
CREATE TYPE "WorkflowStageType" AS ENUM ('REVIEW', 'TASK', 'APPROVAL');

-- CreateEnum
CREATE TYPE "WorkflowAssigneeType" AS ENUM ('ROLE', 'USER', 'ENTITY_ADMIN', 'SUPER_ADMIN', 'INITIATOR');

-- CreateEnum
CREATE TYPE "WorkflowInstanceStatus" AS ENUM ('IN_PROGRESS', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "WorkflowStepStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'APPROVED', 'REJECTED', 'DONE', 'SKIPPED', 'REASSIGNED');

-- CreateEnum
CREATE TYPE "WorkflowRejectBehavior" AS ENUM ('RESTART', 'STEP_BACK', 'CANCEL');



-- CreateTable
CREATE TABLE "WorkflowDefinition" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "subjectType" "WorkflowSubjectType" NOT NULL DEFAULT 'GENERIC',
    "qfEntityId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkflowDefinition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkflowStage" (
    "id" TEXT NOT NULL,
    "definitionId" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "type" "WorkflowStageType" NOT NULL DEFAULT 'APPROVAL',
    "assigneeType" "WorkflowAssigneeType" NOT NULL DEFAULT 'ROLE',
    "assigneeRole" TEXT,
    "assigneeUserId" TEXT,
    "assigneeEntityId" TEXT,
    "slaHours" INTEGER,
    "onReject" "WorkflowRejectBehavior" NOT NULL DEFAULT 'RESTART',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkflowStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkflowInstance" (
    "id" TEXT NOT NULL,
    "definitionId" TEXT NOT NULL,
    "subjectType" "WorkflowSubjectType" NOT NULL,
    "subjectId" TEXT,
    "title" TEXT NOT NULL,
    "status" "WorkflowInstanceStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "currentLevel" INTEGER NOT NULL DEFAULT 1,
    "initiatedById" TEXT NOT NULL,
    "qfEntityId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "WorkflowInstance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkflowStep" (
    "id" TEXT NOT NULL,
    "instanceId" TEXT NOT NULL,
    "stageId" TEXT,
    "level" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "type" "WorkflowStageType" NOT NULL,
    "status" "WorkflowStepStatus" NOT NULL DEFAULT 'PENDING',
    "assigneeType" "WorkflowAssigneeType" NOT NULL,
    "assigneeRole" TEXT,
    "assigneeUserId" TEXT,
    "assigneeEntityId" TEXT,
    "comment" TEXT,
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "dueAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkflowStep_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WorkflowDefinition_subjectType_idx" ON "WorkflowDefinition"("subjectType");

-- CreateIndex
CREATE INDEX "WorkflowDefinition_qfEntityId_idx" ON "WorkflowDefinition"("qfEntityId");

-- CreateIndex
CREATE INDEX "WorkflowStage_definitionId_idx" ON "WorkflowStage"("definitionId");

-- CreateIndex
CREATE UNIQUE INDEX "WorkflowStage_definitionId_level_key" ON "WorkflowStage"("definitionId", "level");

-- CreateIndex
CREATE INDEX "WorkflowInstance_status_idx" ON "WorkflowInstance"("status");

-- CreateIndex
CREATE INDEX "WorkflowInstance_subjectType_subjectId_idx" ON "WorkflowInstance"("subjectType", "subjectId");

-- CreateIndex
CREATE INDEX "WorkflowInstance_qfEntityId_idx" ON "WorkflowInstance"("qfEntityId");

-- CreateIndex
CREATE INDEX "WorkflowStep_instanceId_idx" ON "WorkflowStep"("instanceId");

-- CreateIndex
CREATE INDEX "WorkflowStep_status_idx" ON "WorkflowStep"("status");

-- CreateIndex
CREATE INDEX "WorkflowStep_assigneeUserId_idx" ON "WorkflowStep"("assigneeUserId");

-- AddForeignKey
ALTER TABLE "WorkflowDefinition" ADD CONSTRAINT "WorkflowDefinition_qfEntityId_fkey" FOREIGN KEY ("qfEntityId") REFERENCES "QFEntity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowStage" ADD CONSTRAINT "WorkflowStage_definitionId_fkey" FOREIGN KEY ("definitionId") REFERENCES "WorkflowDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowInstance" ADD CONSTRAINT "WorkflowInstance_definitionId_fkey" FOREIGN KEY ("definitionId") REFERENCES "WorkflowDefinition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowInstance" ADD CONSTRAINT "WorkflowInstance_qfEntityId_fkey" FOREIGN KEY ("qfEntityId") REFERENCES "QFEntity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowStep" ADD CONSTRAINT "WorkflowStep_instanceId_fkey" FOREIGN KEY ("instanceId") REFERENCES "WorkflowInstance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkflowStep" ADD CONSTRAINT "WorkflowStep_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "WorkflowStage"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE', 'BLOCKED');
CREATE TYPE "TaskPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH');
CREATE TYPE "TaskSubjectType" AS ENUM ('PERSON', 'ORGANIZATION', 'POSITION');

-- CreateTable
CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
    "priority" "TaskPriority" NOT NULL DEFAULT 'MEDIUM',
    "qfEntityId" TEXT NOT NULL,
    "assigneeId" TEXT,
    "reviewerId" TEXT,
    "createdById" TEXT NOT NULL,
    "dueDate" DATE,
    "subjectType" "TaskSubjectType",
    "subjectId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Task_qfEntityId_idx" ON "Task"("qfEntityId");
CREATE INDEX "Task_assigneeId_idx" ON "Task"("assigneeId");
CREATE INDEX "Task_status_idx" ON "Task"("status");
CREATE INDEX "Task_subjectType_subjectId_idx" ON "Task"("subjectType", "subjectId");

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_qfEntityId_fkey" FOREIGN KEY ("qfEntityId") REFERENCES "QFEntity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

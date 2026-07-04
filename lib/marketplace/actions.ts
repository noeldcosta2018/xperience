"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { OpportunityType, OpportunityMatchStatus, OpportunityStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { canEditProfiles, canAddInteractions } from "@/lib/access/can";
import { writeAudit } from "@/lib/audit";
import { rankCandidates } from "@/lib/marketplace/matching";

const OPP_TYPES: OpportunityType[] = ["GIG", "PROJECT", "MENTORING", "ADVISORY"];
const MATCH_STATUSES: OpportunityMatchStatus[] = [
  "SUGGESTED",
  "SHORTLISTED",
  "CONTACTED",
  "PLACED",
  "DECLINED",
];

function str(v: FormDataEntryValue | null): string {
  return (v ?? "").toString();
}
function parseDate(v: FormDataEntryValue | null): Date | null {
  const s = str(v).trim();
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

// Run the matcher over the directory and (re)seed SUGGESTED matches for an
// opportunity. Human-worked matches (shortlisted, contacted, placed, declined)
// are preserved; only their score/rationale refresh.
async function buildMatches(opportunityId: string, requiredExpertiseIds: string[], createdById: string) {
  if (!requiredExpertiseIds.length) return;
  const people = await prisma.person.findMany({
    where: { deletedAt: null, status: "ACTIVE" },
    select: {
      id: true,
      fullName: true,
      openToEngage: true,
      validationStatus: true,
      engagementCount: true,
      expertise: { include: { expertise: { select: { id: true, name: true } } } },
    },
  });
  const candidates = people.map((p) => ({
    personId: p.id,
    fullName: p.fullName,
    openToEngage: p.openToEngage,
    validated: p.validationStatus === "VERIFIED",
    engagementCount: p.engagementCount,
    expertise: p.expertise.map((pe) => ({ id: pe.expertise.id, name: pe.expertise.name })),
  }));

  const ranked = rankCandidates({ requiredExpertiseIds }, candidates, 12);

  // Clear stale suggestions, then upsert the fresh ranking.
  await prisma.opportunityMatch.deleteMany({ where: { opportunityId, status: "SUGGESTED" } });
  for (const r of ranked) {
    await prisma.opportunityMatch.upsert({
      where: { opportunityId_personId: { opportunityId, personId: r.personId } },
      update: { score: r.score, rationale: r.rationale },
      create: {
        opportunityId,
        personId: r.personId,
        score: r.score,
        rationale: r.rationale,
        status: "SUGGESTED",
        createdById,
      },
    });
  }
}

// Post a new opportunity, owned by the poster's entity, then seed candidate
// matches from the directory. Audited.
export async function createOpportunity(formData: FormData) {
  const ctx = await requireSession();
  if (!canEditProfiles(ctx.roleName)) return;

  const title = str(formData.get("title")).trim();
  const type = str(formData.get("type")) as OpportunityType;
  if (!title || !OPP_TYPES.includes(type)) return;

  const commitment = str(formData.get("commitment")).trim() || null;
  const description = str(formData.get("description")).trim() || null;
  const expertiseIds = formData.getAll("expertiseIds").map(String).filter(Boolean);
  const startDate = parseDate(formData.get("startDate"));
  const endDate = parseDate(formData.get("endDate"));

  const opp = await prisma.opportunity.create({
    data: {
      title,
      type,
      commitment,
      description,
      qfEntityId: ctx.qfEntityId,
      createdById: ctx.userId,
      startDate,
      endDate,
      expertise: { create: expertiseIds.map((id) => ({ expertiseId: id })) },
    },
  });

  await buildMatches(opp.id, expertiseIds, ctx.userId);

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "Opportunity",
    resourceId: opp.id,
    after: { title, type, expertiseIds },
  });

  revalidatePath("/marketplace");
  redirect(`/marketplace/${opp.id}`);
}

// Re-run matching for an existing opportunity.
export async function regenerateMatches(opportunityId: string) {
  const ctx = await requireSession();
  if (!canAddInteractions(ctx.roleName)) return;
  const opp = await prisma.opportunity.findFirst({
    where: { id: opportunityId, deletedAt: null },
    include: { expertise: { select: { expertiseId: true } } },
  });
  if (!opp) return;
  await buildMatches(
    opportunityId,
    opp.expertise.map((e) => e.expertiseId),
    ctx.userId,
  );
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "OpportunityMatch",
    resourceId: opportunityId,
    after: { regenerated: true },
  });
  revalidatePath(`/marketplace/${opportunityId}`);
}

// Advance a candidate match through the pipeline (shortlist, contact, place,
// decline). Audited.
export async function setMatchStatus(matchId: string, next: string) {
  const ctx = await requireSession();
  if (!canAddInteractions(ctx.roleName)) return;
  const status = next as OpportunityMatchStatus;
  if (!MATCH_STATUSES.includes(status)) return;

  const match = await prisma.opportunityMatch.findUnique({
    where: { id: matchId },
    select: { status: true, opportunityId: true },
  });
  if (!match) return;

  await prisma.opportunityMatch.update({ where: { id: matchId }, data: { status } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "OpportunityMatch",
    resourceId: matchId,
    before: { status: match.status },
    after: { status },
  });
  revalidatePath(`/marketplace/${match.opportunityId}`);
}

// Open / close an opportunity.
export async function setOpportunityStatus(opportunityId: string, formData: FormData) {
  const ctx = await requireSession();
  if (!canEditProfiles(ctx.roleName)) return;
  const status = str(formData.get("status")) as OpportunityStatus;
  if (!["OPEN", "CLOSED", "FILLED"].includes(status)) return;
  await prisma.opportunity.update({ where: { id: opportunityId }, data: { status } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "Opportunity",
    resourceId: opportunityId,
    after: { status },
  });
  revalidatePath(`/marketplace/${opportunityId}`);
  revalidatePath("/marketplace");
}

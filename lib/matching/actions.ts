"use server";

import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { assertCanManagePosition } from "@/lib/succession/guard";
import { mapCandidate } from "@/lib/succession/actions";
import { writeAudit } from "@/lib/audit";
import { defaultMatchEngine, type Suggestion } from "./engine";
import { buildCandidateSignals } from "./signal";

// Suggest and rank directory candidates for a position. AI only suggests — a
// human confirms via confirmSuggestion. Every run is audited. Protected
// attributes (gender, Demographic-category tags) are excluded from the signal.
export async function suggestCandidates(positionId: string): Promise<Suggestion[]> {
  const ctx = await requireSession();
  await assertCanManagePosition(ctx, positionId);

  const position = await prisma.position.findUnique({ where: { id: positionId } });
  if (!position) throw new Error("Not found");

  const mapped = await prisma.positionMapping.findMany({
    where: { positionId },
    select: { personId: true },
  });
  const mappedIds = mapped.map((m) => m.personId);

  const people = await prisma.person.findMany({
    where: { deletedAt: null, ...(mappedIds.length ? { id: { notIn: mappedIds } } : {}) },
    select: {
      id: true,
      fullName: true,
      region: true,
      bio: true,
      // NOTE: gender is deliberately NOT selected — it must not enter the signal.
      expertise: { select: { expertise: { select: { name: true } } } },
    },
    take: 200,
  });
  const ids = people.map((p) => p.id);

  const [tagRows, interactionRows] = await Promise.all([
    ids.length
      ? prisma.tagAssignment.findMany({
          where: { subjectType: "PERSON", subjectId: { in: ids } },
          include: { tag: { include: { category: true } } },
        })
      : Promise.resolve([]),
    ids.length
      ? prisma.interaction.findMany({
          where: { subjectType: "PERSON", subjectId: { in: ids }, deletedAt: null },
          select: { subjectId: true },
        })
      : Promise.resolve([]),
  ]);

  const qfSet = new Set(interactionRows.map((i) => i.subjectId));
  const candidates = buildCandidateSignals(
    people,
    tagRows.map((t) => ({
      subjectId: t.subjectId,
      name: t.tag.name,
      category: t.tag.category.name,
    })),
    qfSet,
  );

  const suggestions = defaultMatchEngine.suggest(
    {
      title: position.title,
      type: position.type,
      description: position.description,
      criteria: position.criteria,
    },
    candidates,
    5,
  );

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "PositionSuggestionRun",
    resourceId: positionId,
    after: {
      criteria: position.criteria,
      type: position.type,
      ranked: suggestions.map((s) => ({ personId: s.personId, score: s.score })),
    },
  });

  return suggestions;
}

// Human confirms an AI suggestion into a real mapping (never automatic).
export async function confirmSuggestion(positionId: string, personId: string) {
  await mapCandidate(positionId, personId);
}

import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { writeAudit } from "@/lib/audit";

export const runtime = "nodejs";

// Records an expert surfaced by the intelligence search into the working set.
// Audited so the action is traceable; safe to call more than once.
export async function POST(req: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let personId = "";
  try {
    const body = (await req.json()) as { personId?: unknown };
    personId = (body.personId ?? "").toString();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  if (!personId) return NextResponse.json({ error: "Missing personId" }, { status: 400 });

  const person = await prisma.person.findFirst({
    where: { id: personId, deletedAt: null },
    select: { id: true, fullName: true },
  });
  if (!person) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "SavedTalent",
    resourceId: person.id,
    after: { personId: person.id, fullName: person.fullName },
  });

  return NextResponse.json({ ok: true });
}

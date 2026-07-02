import type { CandidateSignal } from "./engine";

// Pure assembly of match signals from directory data, with protected attributes
// excluded. Gender is never passed in; Demographic-category tags are dropped
// here. Kept pure so the fairness guarantee is unit-testable without a DB.

export type PersonForMatch = {
  id: string;
  fullName: string;
  region: string | null;
  bio: string | null;
  expertise: { expertise: { name: string } }[];
};

export type TagForMatch = {
  subjectId: string;
  name: string;
  category: string;
};

const PROTECTED_TAG_CATEGORY = "Demographic";

export function buildCandidateSignals(
  people: PersonForMatch[],
  tags: TagForMatch[],
  qfPersonIds: Set<string>,
): CandidateSignal[] {
  const tagsByPerson = new Map<string, string[]>();
  for (const t of tags) {
    if (t.category === PROTECTED_TAG_CATEGORY) continue; // fairness: exclude protected tags
    const arr = tagsByPerson.get(t.subjectId) ?? [];
    arr.push(t.name);
    tagsByPerson.set(t.subjectId, arr);
  }

  return people.map((p) => ({
    personId: p.id,
    fullName: p.fullName,
    expertise: p.expertise.map((e) => e.expertise.name),
    tags: tagsByPerson.get(p.id) ?? [],
    region: p.region,
    bio: p.bio,
    hasQfInvolvement: qfPersonIds.has(p.id),
  }));
}

// Profile completeness scoring (R3). A shared, pure function so the governance
// snapshot, the operational analytics, and the profile itself all report the
// same number. A profile is "complete" when the fields that make it useful for
// discovery and outreach are present. Kept deliberately field-level so the
// missing-field list can drive the validation queue.

export type ScorablePerson = {
  primaryEmail: string | null;
  phone: string | null;
  bio: string | null;
  linkedinUrl: string | null;
  country: string | null;
  hasCurrentAffiliation: boolean;
  hasExpertise: boolean;
};

type Dimension = {
  key: string;
  has: (p: ScorablePerson) => boolean;
};

// Equal-weight dimensions. Each contributes one share of the score.
const DIMENSIONS: Dimension[] = [
  { key: "email", has: (p) => !!p.primaryEmail },
  { key: "phone", has: (p) => !!p.phone },
  { key: "bio", has: (p) => !!p.bio && p.bio.trim().length > 0 },
  { key: "country", has: (p) => !!p.country },
  { key: "linkedin", has: (p) => !!p.linkedinUrl },
  { key: "affiliation", has: (p) => p.hasCurrentAffiliation },
  { key: "expertise", has: (p) => p.hasExpertise },
];

export type CompletenessResult = {
  score: number; // 0-100
  filled: number;
  total: number;
  missing: string[]; // dimension keys that are absent
};

// Score a single person 0-100 and list which dimensions are missing.
export function scorePerson(p: ScorablePerson): CompletenessResult {
  const missing: string[] = [];
  let filled = 0;
  for (const d of DIMENSIONS) {
    if (d.has(p)) filled += 1;
    else missing.push(d.key);
  }
  const total = DIMENSIONS.length;
  return { score: Math.round((filled / total) * 100), filled, total, missing };
}

// The completeness dimension keys, in display order.
export const COMPLETENESS_DIMENSIONS = DIMENSIONS.map((d) => d.key);

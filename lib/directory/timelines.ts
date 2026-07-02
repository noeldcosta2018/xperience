// A person profile holds TWO parallel histories that answer different questions.
// They must never be merged into a single feed:
//   1. Affiliation history — their career (where they worked, when).
//   2. QF interaction history — QF's own touchpoints with them.
// This helper keeps them as two distinct lists by construction.

export type PersonTimelines<A, I> = {
  affiliations: A[];
  interactions: I[];
};

export function buildPersonTimelines<A, I>(
  affiliations: A[],
  interactions: I[],
): PersonTimelines<A, I> {
  return {
    affiliations: [...affiliations],
    interactions: [...interactions],
  };
}

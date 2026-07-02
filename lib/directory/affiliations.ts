// Pure affiliation helpers. Career history: a null endDate means "current".

export function deriveIsCurrent(
  endDate: Date | string | null | undefined,
): boolean {
  return endDate === null || endDate === undefined || endDate === "";
}

// Closing an affiliation sets an endDate and flips isCurrent off. The row is
// never deleted — institutional memory is preserved.
export function closeAffiliationData(endDate: Date): {
  endDate: Date;
  isCurrent: false;
} {
  return { endDate, isCurrent: false };
}

// Current first, then most recent start date.
export function sortAffiliationsNewestFirst<
  T extends { startDate: Date; isCurrent: boolean },
>(affiliations: T[]): T[] {
  return [...affiliations].sort((a, b) => {
    if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
    return b.startDate.getTime() - a.startDate.getTime();
  });
}

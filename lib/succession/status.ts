// Pure helpers for succession mapping status. Statuses are the admin-managed
// MappingStatus lookup (not an enum).

export type StatusLike = {
  id: string;
  name: string;
  order: number;
  isTerminal: boolean;
};

// The status a newly-mapped candidate starts in: the first non-terminal status
// by order (e.g. Shortlisted).
export function defaultMappingStatusId(statuses: StatusLike[]): string | null {
  const active = [...statuses]
    .filter((s) => !s.isTerminal)
    .sort((a, b) => a.order - b.order);
  return active[0]?.id ?? statuses[0]?.id ?? null;
}

// Group mappings under each status, ordered. Used to render the board columns.
export function groupMappingsByStatus<T extends { statusId: string }>(
  mappings: T[],
  statuses: StatusLike[],
): { status: StatusLike; mappings: T[] }[] {
  return [...statuses]
    .sort((a, b) => a.order - b.order)
    .map((status) => ({
      status,
      mappings: mappings.filter((m) => m.statusId === status.id),
    }));
}

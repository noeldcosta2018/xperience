// Standard filter: exclude soft-deleted rows from active listings.
export const activeFilter = { deletedAt: null } as const;

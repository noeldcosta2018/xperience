// Pure import mapping/validation/dedupe helpers — no DB, unit-testable.

export const SYSTEM_FIELDS = [
  { key: "fullName", label: "Full name", required: true },
  { key: "primaryEmail", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "country", label: "Country" },
  { key: "region", label: "Region" },
  { key: "bio", label: "Bio" },
] as const;

export type SystemFieldKey = (typeof SYSTEM_FIELDS)[number]["key"];
export type Mapping = Record<string, string>; // systemField -> source header
export type RawRow = Record<string, string>;
export type MappedRow = Record<string, string>;

export function applyMapping(rawRow: RawRow, mapping: Mapping): MappedRow {
  const out: MappedRow = {};
  for (const [field, header] of Object.entries(mapping)) {
    if (!header) continue;
    const value = rawRow[header];
    if (value != null && String(value).trim() !== "") out[field] = String(value).trim();
  }
  return out;
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function validateRow(mapped: MappedRow): string | null {
  if (!mapped.fullName || mapped.fullName.trim() === "") return "Missing full name";
  if (mapped.primaryEmail && !EMAIL_RE.test(mapped.primaryEmail)) return "Invalid email";
  return null;
}

export type ExistingPerson = {
  id: string;
  fullName: string;
  primaryEmail: string | null;
};

// Dedupe: exact email is the strongest signal, then exact name (case-insensitive).
export function bestMatch(
  mapped: MappedRow,
  existing: ExistingPerson[],
): { id: string; confidence: number } | null {
  const email = (mapped.primaryEmail ?? "").toLowerCase().trim();
  const name = (mapped.fullName ?? "").toLowerCase().trim();
  let best: { id: string; confidence: number } | null = null;
  for (const p of existing) {
    let c = 0;
    if (email && p.primaryEmail && p.primaryEmail.toLowerCase().trim() === email) {
      c = Math.max(c, 0.95);
    }
    if (name && p.fullName.toLowerCase().trim() === name) c = Math.max(c, 0.8);
    if (c > 0 && (!best || c > best.confidence)) best = { id: p.id, confidence: c };
  }
  return best;
}

export function defaultResolution(
  error: string | null,
  match: { confidence: number } | null,
): "LINK" | "CREATE_NEW" | "SKIP" {
  if (error) return "SKIP";
  if (match && match.confidence >= 0.8) return "LINK";
  return "CREATE_NEW";
}

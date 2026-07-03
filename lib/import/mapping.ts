// Pure import mapping/validation/dedupe helpers — no DB, unit-testable.

// The governed attribute model: the canonical importable Person fields, in the
// order shown in the mapping step. `required` fields must be present to commit.
export const SYSTEM_FIELDS = [
  { key: "fullName", label: "Full name", required: true },
  { key: "honorific", label: "Honorific" },
  { key: "primaryEmail", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "locationType", label: "Location type" },
  { key: "country", label: "Country" },
  { key: "region", label: "Region" },
  { key: "linkedinUrl", label: "LinkedIn URL" },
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

// Normalize a free-text location to the governed enum, accepting common
// synonyms. Returns null if it can't be recognised.
export function normalizeLocationType(v: string | undefined): "LOCAL" | "INTERNATIONAL" | null {
  if (!v) return null;
  const s = v.trim().toUpperCase();
  if (["LOCAL", "DOMESTIC", "QATAR", "QA"].includes(s)) return "LOCAL";
  if (["INTERNATIONAL", "INTL", "GLOBAL", "OVERSEAS", "ABROAD"].includes(s)) return "INTERNATIONAL";
  return null;
}

// Validate a mapped row against the governed attribute model. Returns the first
// problem as a short message, or null when the row is clean enough to commit.
export function validateRow(mapped: MappedRow): string | null {
  if (!mapped.fullName || mapped.fullName.trim() === "") return "Missing full name";
  if (mapped.primaryEmail && !EMAIL_RE.test(mapped.primaryEmail)) return "Invalid email";
  if (mapped.phone && (mapped.phone.replace(/\D/g, "").length < 6)) return "Invalid phone";
  if (mapped.locationType && !normalizeLocationType(mapped.locationType)) {
    return "Invalid location type";
  }
  if (mapped.linkedinUrl && !/linkedin\./i.test(mapped.linkedinUrl)) return "Invalid LinkedIn URL";
  return null;
}

// Canonicalise a validated row before it is written (governed data going in).
export function normalizeRow(mapped: MappedRow): MappedRow {
  const out: MappedRow = { ...mapped };
  if (out.primaryEmail) out.primaryEmail = out.primaryEmail.toLowerCase().trim();
  const loc = normalizeLocationType(out.locationType);
  if (loc) out.locationType = loc;
  else delete out.locationType;
  return out;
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

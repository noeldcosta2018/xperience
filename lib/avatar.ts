// Deterministic demo avatars. Person portraits are gender-matched stock photos
// keyed by a stable hash of the id (so a person always shows the same face);
// people with no usable gender, and organizations, fall back to a monogram.

function hash(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

export function personPortrait(gender: string | null | undefined, id: string): string | null {
  const folder = gender === "FEMALE" ? "women" : gender === "MALE" ? "men" : null;
  if (!folder) return null;
  return `https://randomuser.me/api/portraits/${folder}/${hash(id) % 100}.jpg`;
}

const HONORIFIC_RE = /^(Dr\.|Prof\.|H\.E\.|Sheikh|Sheikha|Eng\.|Mr\.|Ms\.|Mrs\.)\s+/i;

export function initials(name: string): string {
  const clean = name.replace(HONORIFIC_RE, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  const picked = parts.length >= 2 ? [parts[0], parts[parts.length - 1]] : parts;
  return picked.map((w) => w[0]?.toUpperCase() ?? "").join("") || "?";
}

// A deterministic accent index (0/1/2) for monogram tinting.
export function accentIndex(id: string): number {
  return hash(id) % 3;
}

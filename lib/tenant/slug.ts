// Pure subdomain → entity-slug resolution. No DB, no framework — safe to import
// from edge middleware and unit-testable.
//
// Rules:
// - An explicit override (dev `?entity=` query) wins.
// - localhost / bare IPs / non-subdomain hosts fall back to the dev default
//   (NEXT_PUBLIC_DEV_ENTITY_SLUG), so local dev works without real subdomains.
// - Otherwise the first label of the host is the entity slug (wise.qftalent.qa
//   → "wise"). `www` is ignored.
export function resolveEntitySlug(
  host: string | null | undefined,
  override?: string | null,
): string | null {
  const devDefault = process.env.NEXT_PUBLIC_DEV_ENTITY_SLUG || null;

  if (override) return override;
  if (!host) return devDefault;

  const hostname = host.split(":")[0].toLowerCase();
  if (hostname === "localhost" || /^[0-9.]+$/.test(hostname)) return devDefault;

  const parts = hostname.split(".");
  if (parts.length < 3) return devDefault;

  const sub = parts[0];
  if (!sub || sub === "www") return devDefault;
  return sub;
}

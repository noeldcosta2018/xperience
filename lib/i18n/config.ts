// Locale configuration. Cookie-based (no route prefix) so it layers cleanly on
// top of the existing subdomain/entity resolution and auth without moving every
// route under a [locale] segment.
export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "xp-locale";

export function isLocale(v: string | undefined | null): v is Locale {
  return v === "en" || v === "ar";
}

export function dirFor(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

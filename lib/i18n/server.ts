import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, dirFor, isLocale, type Locale } from "./config";
import { getDictionary, type MessageKey } from "./dictionaries";

// Resolve the active locale from the cookie (server components / actions).
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

// Server-side translation bundle: locale, direction, dictionary and a t().
export async function getI18n() {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return {
    locale,
    dir: dirFor(locale),
    dict,
    t: (key: MessageKey) => dict[key] ?? key,
  };
}

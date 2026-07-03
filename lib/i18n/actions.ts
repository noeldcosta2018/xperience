"use server";

import { cookies } from "next/headers";
import { LOCALE_COOKIE, isLocale } from "./config";

// Persist the chosen locale. The client refreshes after calling this so the
// server re-renders with the new language + direction.
export async function setLocale(locale: string) {
  const value = isLocale(locale) ? locale : "en";
  const store = await cookies();
  store.set(LOCALE_COOKIE, value, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}

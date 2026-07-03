"use client";

import { createContext, useContext } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary, MessageKey } from "@/lib/i18n/dictionaries";

type I18nValue = { locale: Locale; dir: "ltr" | "rtl"; dict: Dictionary };

const I18nContext = createContext<I18nValue | null>(null);

// Makes the active locale + dictionary available to client components. The
// dictionary is passed down from the server root layout (no client fetch).
export function I18nProvider({
  locale,
  dir,
  dict,
  children,
}: I18nValue & { children: React.ReactNode }) {
  return <I18nContext.Provider value={{ locale, dir, dict }}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

export function useT(): (key: MessageKey) => string {
  const { dict } = useI18n();
  return (key) => dict[key] ?? key;
}

"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { setLocale } from "@/lib/i18n/actions";
import { useI18n, useT } from "./I18nProvider";

// EN ⇄ AR switch. Persists the choice server-side then refreshes so the whole
// tree re-renders in the new language and direction. Label shows the OTHER
// language (its own name).
export function LanguageToggle({ className = "" }: { className?: string }) {
  const { locale } = useI18n();
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next = locale === "ar" ? "en" : "ar";

  return (
    <button
      type="button"
      aria-label={t("nav.languageAria")}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await setLocale(next);
          router.refresh();
        })
      }
      className={`text-nav-foreground/70 hover:text-nav-foreground inline-flex h-8 items-center gap-1.5 rounded-full border border-[color:color-mix(in_oklab,var(--nav-foreground)_20%,transparent)] px-3 text-xs font-medium transition-colors hover:border-[color:color-mix(in_oklab,var(--nav-foreground)_38%,transparent)] disabled:opacity-60 ${className}`}
    >
      <Languages className="h-3.5 w-3.5" aria-hidden />
      {t("nav.language")}
    </button>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { useT } from "@/components/i18n/I18nProvider";

// Streams the leadership executive briefing. Bullet points, rendered as they
// arrive. Mounted once on the Insights page.
export function ExecutiveBriefing() {
  const t = useT();
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const ctrl = new AbortController();
    (async () => {
      try {
        const res = await fetch("/api/insights/executive", {
          method: "POST",
          signal: ctrl.signal,
        });
        if (!res.body) throw new Error("no body");
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!cancelled) {
            setLoading(false);
            setText((p) => p + dec.decode(value, { stream: true }));
          }
        }
      } catch {
        /* aborted or failed */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      ctrl.abort();
    };
  }, []);

  // Render bullet lines. The model emits "- " prefixed lines; strip the marker
  // and show a styled list. Fallback text uses the same shape.
  const bullets = text
    .split("\n")
    .map((l) => l.replace(/^\s*[-*]\s?/, "").trim())
    .filter(Boolean);

  return (
    <div className="bg-nav text-nav-foreground rounded-2xl p-6 sm:p-7 shadow-sm">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="xp-serif text-lg font-medium tracking-tight">{t("insights.briefingTitle")}</h2>
        <span className="text-nav-foreground/50 text-[11px] tracking-wider uppercase">
          {t("insights.briefingSubtitle")}
        </span>
      </div>
      <div className="mt-4">
        {loading && !text ? (
          <p className="text-nav-foreground/70 flex items-center gap-2 text-sm italic">
            <Sparkles className="h-4 w-4 animate-pulse" aria-hidden />
            {t("insights.generating")}…
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {bullets.map((b, i) => (
              <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
                <span className="bg-nav-foreground/50 mt-2 h-1.5 w-1.5 shrink-0 rounded-full" aria-hidden />
                <span className="text-nav-foreground/90">{b}</span>
              </li>
            ))}
            {loading && <span className="xp-caret" aria-hidden />}
          </ul>
        )}
      </div>
    </div>
  );
}

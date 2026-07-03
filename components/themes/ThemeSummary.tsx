"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { useT } from "@/components/i18n/I18nProvider";

// Streams the AI thematic overview for a theme. Keyed by tagId upstream so a new
// theme remounts with fresh state.
export function ThemeSummary({ tagId }: { tagId: string }) {
  const t = useT();
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const ctrl = new AbortController();
    (async () => {
      try {
        const res = await fetch("/api/themes/summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tagId }),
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
  }, [tagId]);

  return (
    <div className="border-coral/25 bg-coral/[0.05] rounded-xl border p-5">
      <h2 className="text-coral-ink mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase">
        <Sparkles className="h-3.5 w-3.5" aria-hidden />
        {t("themes.overview")}
      </h2>
      {loading && !text ? (
        <p className="text-muted-foreground flex items-center text-sm italic">{t("themes.generating")}…</p>
      ) : (
        <p className="text-foreground/90 text-sm leading-relaxed">
          {text}
          {loading && <span className="xp-caret" aria-hidden />}
        </p>
      )}
    </div>
  );
}

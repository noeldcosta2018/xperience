"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, ChevronLeft, ChevronRight } from "lucide-react";
import { Portrait } from "./Portrait";
import { useT } from "@/components/i18n/I18nProvider";

export type MarqueeExpert = {
  id: string;
  fullName: string;
  honorific: string | null;
  gender: string | null;
  photoUrl: string | null;
  role: string;
  org: string;
};

// A carousel of experts and their current positions. Shows a page at a time
// (3 on desktop, 2 on tablet, 1 on mobile) and auto-advances one page every few
// seconds. Pauses on hover; auto-advance is disabled under prefers-reduced-motion.
export function ExpertsCarousel({ experts }: { experts: MarqueeExpert[] }) {
  const t = useT();
  const [perView, setPerView] = useState(3);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const lg = window.matchMedia("(min-width: 1024px)");
    const sm = window.matchMedia("(min-width: 640px)");
    const update = () => setPerView(lg.matches ? 3 : sm.matches ? 2 : 1);
    update();
    lg.addEventListener("change", update);
    sm.addEventListener("change", update);
    return () => {
      lg.removeEventListener("change", update);
      sm.removeEventListener("change", update);
    };
  }, []);

  const maxIndex = Math.max(0, experts.length - perView);
  // Clamp for display without writing state in an effect (survives resize).
  const view = Math.min(index, maxIndex);

  // Auto-advance one page at a time. This is an explicitly requested product
  // feature, so it runs regardless of the OS reduced-motion setting (which was
  // silently disabling it on desktops that have "reduce motion" enabled).
  useEffect(() => {
    if (paused || experts.length <= perView) return;
    const t = setInterval(() => {
      setIndex((i) => (i + perView > maxIndex ? 0 : i + perView));
    }, 4000);
    return () => clearInterval(t);
  }, [paused, perView, maxIndex, experts.length]);

  if (experts.length === 0) return null;

  const go = (dir: number) =>
    setIndex((i) => {
      const next = i + dir * perView;
      if (next < 0) return maxIndex;
      if (next > maxIndex) return 0;
      return next;
    });

  const pages = Math.ceil(experts.length / perView);
  const currentPage = Math.round(view / perView);

  return (
    <section aria-label={t("dir.featuredExperts")} aria-roledescription="carousel">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="bg-turquoise h-2 w-2" aria-hidden />
          <h2 className="text-muted-foreground text-xs font-medium tracking-[0.18em] uppercase">
            {t("dir.expertsAcrossNetwork")}
          </h2>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={t("dir.previousExperts")}
            className="border-border text-muted-foreground hover:text-foreground hover:border-border-strong flex h-8 w-8 items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:outline-none"
          >
            <ChevronLeft className="xp-flip-rtl h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={t("dir.nextExperts")}
            className="border-border text-muted-foreground hover:text-foreground hover:border-border-strong flex h-8 w-8 items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:outline-none"
          >
            <ChevronRight className="xp-flip-rtl h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        className="overflow-hidden"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <ul
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${view * (100 / perView)}%)` }}
        >
          {experts.map((e) => (
            <li
              key={e.id}
              className="shrink-0 px-2 first:ps-0 last:pe-0"
              style={{ flex: `0 0 ${100 / perView}%` }}
            >
              <Link
                href={`/people/${e.id}`}
                className="xp-result-card bg-card border-border hover:border-coral/50 flex h-full flex-col gap-4 rounded-2xl border p-5 transition-colors duration-200"
              >
                <div className="flex items-center gap-3.5">
                  <Portrait
                    name={e.fullName}
                    gender={e.gender}
                    id={e.id}
                    photoUrl={e.photoUrl}
                    className="h-14 w-14"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-medium">
                      {e.honorific ? `${e.honorific} ` : ""}
                      {e.fullName}
                    </span>
                    <span className="text-muted-foreground block truncate text-xs">{e.org}</span>
                  </span>
                </div>
                <div className="border-border text-muted-foreground flex items-center gap-2 border-t pt-3.5 text-sm">
                  <Briefcase className="text-coral-ink h-4 w-4 shrink-0" aria-hidden />
                  <span className="truncate">{e.role}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex justify-center gap-1.5" role="tablist" aria-label={t("dir.expertPages")}>
        {Array.from({ length: pages }).map((_, p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={p === currentPage}
            aria-label={`${t("dir.page")} ${p + 1}`}
            onClick={() => setIndex(Math.min(p * perView, maxIndex))}
            className={`h-1.5 rounded-full transition-all ${
              p === currentPage ? "bg-coral w-5" : "bg-border hover:bg-border-strong w-1.5"
            }`}
          />
        ))}
      </div>
    </section>
  );
}

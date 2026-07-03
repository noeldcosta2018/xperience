"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { type Story, storyImage } from "@/lib/inspiration";

const DOT: Record<string, string> = {
  Research: "bg-turquoise",
  Education: "bg-coral",
  "Arts & Culture": "bg-gold",
  "Social Progress": "bg-turquoise",
  Community: "bg-coral",
  Story: "bg-turquoise",
};

// Editorial feed: a photographic featured lead, a category filter, and a clean
// divided list of stories, all linking out to qf.org.qa. Blends into the app's
// serif + burgundy/teal style.
export function InspirationFeed({ stories }: { stories: Story[] }) {
  const categories = useMemo(() => {
    const set: string[] = [];
    for (const s of stories) if (!set.includes(s.category)) set.push(s.category);
    return ["All", ...set];
  }, [stories]);

  const [active, setActive] = useState("All");
  const filtered = active === "All" ? stories : stories.filter((s) => s.category === active);
  const [lead, ...rest] = filtered;

  return (
    <div className="flex flex-col gap-8">
      {/* Category filter */}
      <div className="border-border flex flex-wrap gap-2 border-b pb-6">
        {categories.map((c) => {
          const on = c === active;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setActive(c)}
              aria-pressed={on}
              className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:outline-none ${
                on
                  ? "border-accent-coral/70 bg-coral/10 text-foreground font-medium"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>

      {/* Featured lead */}
      {lead && (
        <a
          href={lead.href}
          target="_blank"
          rel="noopener noreferrer"
          className="group border-border relative block overflow-hidden rounded-2xl border"
        >
          <div
            className="relative aspect-[16/9] bg-cover bg-center sm:aspect-[16/7]"
            style={{ backgroundImage: `url(${storyImage(lead.category)})` }}
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(20,12,20,0.15) 0%, rgba(122,18,48,0.35) 45%, rgba(11,12,16,0.92) 100%)",
              }}
            />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
              <span className="mb-3 inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-white/85 uppercase">
                <span className={`h-2 w-2 rounded-full ${DOT[lead.category] ?? "bg-turquoise"}`} aria-hidden />
                {lead.category}
              </span>
              <h2 className="xp-serif max-w-3xl text-2xl leading-tight font-medium text-balance sm:text-3xl">
                {lead.title}
              </h2>
              {lead.teaser && (
                <p className="mt-2 hidden max-w-2xl text-sm text-white/80 sm:block">{lead.teaser}</p>
              )}
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-white">
                Read on qf.org.qa
                <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </span>
            </div>
          </div>
        </a>
      )}

      {/* Divided list */}
      {rest.length > 0 && (
        <div className="divide-border flex flex-col divide-y">
          {rest.map((s) => (
            <a
              key={s.href}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group grid items-start gap-4 py-6 first:pt-0 sm:grid-cols-[1fr_auto]"
            >
              <div>
                <span className="text-muted-foreground mb-2 inline-flex items-center gap-2 text-xs font-medium tracking-wider uppercase">
                  <span className={`h-2 w-2 rounded-full ${DOT[s.category] ?? "bg-turquoise"}`} aria-hidden />
                  {s.category}
                </span>
                <h3 className="xp-serif group-hover:text-coral-ink text-xl leading-snug font-medium transition-colors sm:text-2xl">
                  {s.title}
                </h3>
                {s.teaser && (
                  <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">{s.teaser}</p>
                )}
              </div>
              <span className="text-coral-ink inline-flex shrink-0 items-center gap-1.5 self-start text-sm font-medium sm:pt-1">
                Read
                <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

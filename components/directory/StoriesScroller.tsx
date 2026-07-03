import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Story } from "@/lib/inspiration";

const DOT: Record<string, string> = {
  Research: "bg-turquoise",
  Education: "bg-coral",
  "Arts & Culture": "bg-gold",
  "Social Progress": "bg-turquoise",
  Community: "bg-coral",
};

// Horizontally scrollable row of Qatar Foundation stories, linking out to the
// source. Snap-scrolls; full set lives on /inspiration.
export function StoriesScroller({ stories }: { stories: Story[] }) {
  if (stories.length === 0) return null;
  return (
    <section aria-label="Stories from Qatar Foundation">
      <div className="border-border mb-5 flex flex-wrap items-end justify-between gap-3 border-b pb-4">
        <div>
          <p className="text-coral-ink text-xs font-semibold tracking-[0.18em] uppercase">
            Inspiration
          </p>
          <h2 className="xp-serif mt-1.5 text-2xl font-medium">Stories from Qatar Foundation</h2>
        </div>
        <Link
          href="/inspiration"
          className="text-coral-ink inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
        >
          View all <ArrowUpRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>

      <div className="no-scrollbar -mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2">
        {stories.map((s) => (
          <a
            key={s.href}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            className="xp-result-card group border-border bg-card hover:border-coral/50 flex w-80 shrink-0 snap-start flex-col gap-3 rounded-xl border p-6 transition-colors duration-200"
          >
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${DOT[s.category] ?? "bg-turquoise"}`} aria-hidden />
              <span className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                {s.category}
              </span>
            </div>
            <h3 className="xp-serif group-hover:text-coral-ink text-lg leading-snug font-medium transition-colors">
              {s.title}
            </h3>
            {s.teaser && (
              <p className="text-muted-foreground line-clamp-3 text-sm leading-relaxed">{s.teaser}</p>
            )}
            <span className="text-coral-ink mt-auto inline-flex items-center gap-1 pt-1 text-sm font-medium">
              Read on qf.org.qa
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

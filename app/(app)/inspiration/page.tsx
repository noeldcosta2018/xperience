import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { getStories, INSPIRATION_SOURCE } from "@/lib/inspiration";

export const metadata: Metadata = { title: "Inspiration · Xperience" };

// Category accent (dot). Falls back to teal.
const DOT: Record<string, string> = {
  Research: "bg-turquoise",
  Education: "bg-coral",
  "Arts & Culture": "bg-gold",
  "Social Progress": "bg-turquoise",
  Community: "bg-coral",
};

export default async function InspirationPage() {
  const stories = await getStories();
  return (
    <div className="flex flex-col gap-10">
      <header className="border-border flex flex-wrap items-end justify-between gap-4 border-b pb-6">
        <div>
          <p className="text-coral-ink text-xs font-semibold tracking-[0.2em] uppercase">Inspiration</p>
          <h1 className="xp-serif mt-3 text-3xl font-medium tracking-tight sm:text-4xl">
            Stories from Qatar Foundation
          </h1>
          <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
            Ideas, research and community from across QF, to spark the conversations behind the
            relationships you build. Curated from Qatar Foundation and linked back to the source.
          </p>
        </div>
        <a
          href={INSPIRATION_SOURCE}
          target="_blank"
          rel="noopener noreferrer"
          className="text-coral-ink inline-flex shrink-0 items-center gap-1.5 text-sm font-medium hover:underline"
        >
          View all on qf.org.qa <ArrowUpRight className="h-4 w-4" aria-hidden />
        </a>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stories.map((s) => (
          <a
            key={s.href}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            className="xp-result-card group border-border bg-card hover:border-coral/50 flex flex-col gap-3 rounded-xl border p-6 transition-colors duration-200"
          >
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${DOT[s.category] ?? "bg-turquoise"}`} aria-hidden />
              <span className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                {s.category}
              </span>
            </div>
            <h2 className="group-hover:text-coral-ink text-[17px] leading-snug font-medium transition-colors">
              {s.title}
            </h2>
            {s.teaser && (
              <p className="text-muted-foreground text-sm leading-relaxed">{s.teaser}</p>
            )}
            <span className="text-coral-ink mt-auto inline-flex items-center gap-1 pt-1 text-sm font-medium">
              Read on qf.org.qa
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

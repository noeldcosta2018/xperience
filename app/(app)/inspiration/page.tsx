import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { getStories, INSPIRATION_SOURCE } from "@/lib/inspiration";
import { InspirationFeed } from "@/components/inspiration/InspirationFeed";

export const metadata: Metadata = { title: "Inspiration · Xperience" };

export default async function InspirationPage() {
  const stories = await getStories();
  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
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

      <InspirationFeed stories={stories} />
    </div>
  );
}

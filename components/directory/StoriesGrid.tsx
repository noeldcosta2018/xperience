import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { type Story, storyImage } from "@/lib/inspiration";
import { getI18n } from "@/lib/i18n/server";

// Three-up preview of Qatar Foundation stories with a photo above each title.
// Links out to the source; the full editorial feed lives on /inspiration.
export async function StoriesGrid({ stories }: { stories: Story[] }) {
  const { t } = await getI18n();
  const top = stories.slice(0, 3);
  if (top.length === 0) return null;

  return (
    <section aria-label={t("dir.storiesHeading")}>
      <div className="border-border mb-5 flex flex-wrap items-end justify-between gap-3 border-b pb-4">
        <div>
          <p className="text-coral-ink text-xs font-semibold tracking-[0.18em] uppercase">{t("dir.storiesInspiration")}</p>
          <h2 className="xp-serif mt-1.5 text-2xl font-medium">{t("dir.storiesHeading")}</h2>
        </div>
        <Link
          href="/inspiration"
          className="text-coral-ink inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
        >
          {t("dir.storiesViewAll")} <ArrowUpRight className="xp-flip-rtl h-4 w-4" aria-hidden />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {top.map((s) => (
          <a
            key={s.href}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            className="xp-result-card group border-border bg-card hover:border-coral/50 flex flex-col overflow-hidden rounded-2xl border transition-colors duration-200"
          >
            <div className="relative aspect-video overflow-hidden">
              <Image
                src={storyImage(s.category)}
                alt=""
                width={800}
                height={450}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute top-3 start-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium tracking-wide text-white uppercase backdrop-blur-sm">
                {s.category}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-2 p-5">
              <h3 className="xp-serif group-hover:text-coral-ink text-lg leading-snug font-medium transition-colors">
                {s.title}
              </h3>
              {s.teaser && (
                <p className="text-muted-foreground line-clamp-2 text-sm leading-relaxed">{s.teaser}</p>
              )}
              <span className="text-coral-ink mt-auto inline-flex items-center gap-1 pt-1 text-sm font-medium">
                {t("dir.storiesRead")}
                <ArrowUpRight className="xp-flip-rtl h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

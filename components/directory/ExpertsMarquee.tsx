import Link from "next/link";
import { Portrait } from "./Portrait";

export type MarqueeExpert = {
  id: string;
  fullName: string;
  honorific: string | null;
  gender: string | null;
  photoUrl: string | null;
  role: string;
  org: string;
};

// A continuously scrolling strip of experts and their current positions. The
// track is duplicated so the loop is seamless; it pauses on hover and stops
// under prefers-reduced-motion (see .xp-marquee in globals.css).
export function ExpertsMarquee({ experts }: { experts: MarqueeExpert[] }) {
  if (experts.length === 0) return null;
  const items = [...experts, ...experts];

  return (
    <section aria-label="Featured experts">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="bg-turquoise h-2 w-2" aria-hidden />
        <h2 className="text-muted-foreground text-xs font-medium tracking-[0.18em] uppercase">
          Experts across the network
        </h2>
      </div>

      <div className="xp-marquee -mx-6 px-6">
        <ul className="xp-marquee-track">
          {items.map((e, i) => (
            <li key={`${e.id}-${i}`} className="shrink-0">
              <Link
                href={`/people/${e.id}`}
                aria-hidden={i >= experts.length ? true : undefined}
                tabIndex={i >= experts.length ? -1 : undefined}
                className="bg-card border-border hover:border-coral/50 flex w-72 items-center gap-3 rounded-xl border p-4 transition-colors duration-200"
              >
                <Portrait
                  name={e.fullName}
                  gender={e.gender}
                  id={e.id}
                  photoUrl={e.photoUrl}
                  className="h-11 w-11"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {e.honorific ? `${e.honorific} ` : ""}
                    {e.fullName}
                  </span>
                  <span className="text-muted-foreground block truncate text-xs">
                    {e.role} · {e.org}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

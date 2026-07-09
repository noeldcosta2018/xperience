import Link from "next/link";
import { Search } from "lucide-react";
import { getSessionContext } from "@/lib/auth/session";
import {
  discoverCounts,
  listExpertise,
  listFeaturedExperts,
} from "@/lib/directory/queries";
import { getStories } from "@/lib/inspiration";
import { Portrait } from "@/components/directory/Portrait";
import { ExpertsCarousel, type MarqueeExpert } from "@/components/directory/ExpertsCarousel";
import { StoriesGrid } from "@/components/directory/StoriesGrid";
import { HlsVideo } from "@/components/directory/HlsVideo";
import { ExpertiseExplorer } from "@/components/discover/ExpertiseExplorer";

export const metadata = { title: "Discover · Qatar Foundation" };

// The "Qatar Foundation in Motion" clip — the same Mux HLS stream the directory
// landing uses on every other theme (kept in sync; do not fork).
const VIDEO_SRC =
  "https://stream.mux.com/6lYrz00u1JmCIor01AZCy2lftv8BNsE0101Ev28IHSt78G4.m3u8";
const VIDEO_POSTER =
  "https://image.mux.com/6lYrz00u1JmCIor01AZCy2lftv8BNsE0101Ev28IHSt78G4/thumbnail.jpg?width=1920&height=1080&fit_mode=smartcrop";

// Compact count formatting per the client spec: 1200 -> "1.2k+", 234 -> "200+".
function compactPlus(n: number): string {
  if (n >= 1000) {
    const k = Math.floor(n / 100) / 10;
    return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k+`;
  }
  if (n >= 100) return `${Math.floor(n / 100) * 100}+`;
  return String(n);
}

type StackPerson = MarqueeExpert;

function Avatar({ p, className, ring }: { p?: StackPerson; className: string; ring?: string }) {
  if (!p) return <span className={`rounded-full bg-black/[0.06] ${className}`} aria-hidden />;
  return (
    <span
      className={`inline-flex rounded-full ${className}`}
      style={ring ? { boxShadow: `0 0 0 3px ${ring}` } : undefined}
    >
      <Portrait name={p.fullName} gender={p.gender} id={p.id} photoUrl={p.photoUrl} className="h-full w-full" />
    </span>
  );
}

function CountBadge({
  n,
  color,
  people,
  position,
  tail,
  delay,
}: {
  n: string;
  color: string;
  people: StackPerson[];
  position: string;
  tail: string;
  delay: string;
}) {
  return (
    <span className={`absolute z-20 ${position}`}>
      <span
        className="tns-pop relative inline-flex items-center gap-2 rounded-full py-1.5 pr-4 pl-1.5 text-[13px] font-bold text-white shadow-[0_10px_24px_-6px_rgba(15,18,20,0.45)]"
        style={{ background: color, animationDelay: delay }}
      >
        <span className="flex -space-x-2.5">
          {people.slice(0, 3).map((p) => (
            <Avatar key={p.id} p={p} className="h-6 w-6 ring-2 ring-white" />
          ))}
        </span>
        {n}
        <span className={`absolute h-3 w-3 rotate-45 ${tail}`} style={{ background: color }} aria-hidden />
      </span>
    </span>
  );
}

// A faint "profile card" peeking from behind the central illustration.
function GhostCard({ className, avatar, lines = 2 }: { className: string; avatar?: StackPerson; lines?: number }) {
  return (
    <span
      className={`absolute flex items-center gap-2 rounded-xl border border-black/[0.03] bg-white p-2 shadow-[0_10px_28px_-16px_rgba(15,18,20,0.28)] ${className}`}
      aria-hidden
    >
      {avatar ? (
        <Avatar p={avatar} className="h-7 w-7" />
      ) : (
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#0a3c34]/[0.08] text-[#0a3c34]/70">
          <GraduateGlyph className="size-4" />
        </span>
      )}
      <span className="flex flex-1 flex-col gap-1.5">
        {Array.from({ length: lines }).map((_, i) => (
          <span key={i} className="h-1.5 rounded-full bg-black/[0.06]" style={{ width: i === lines - 1 ? "55%" : "90%" }} />
        ))}
      </span>
    </span>
  );
}

// A graduate: mortarboard + tassel over a head and shoulders. Filled, so it
// reads white on the green tile and as a faint silhouette on the ID cards
// (matching the client reference).
function GraduateGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="currentColor" className={className} aria-hidden>
      <path d="M24 7 L43 13 L24 19 L5 13 Z" />
      <path d="M40.6 13.6 V19 a1.4 1.4 0 1 1-2.8 0 v-3.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="24" cy="26" r="5.6" />
      <path d="M12.5 42 c0-6 5.2-9 11.5-9 s11.5 3 11.5 9 z" />
    </svg>
  );
}

// The three hero illustrations, sized to sit inside the card's grey top panel.
function CardArt({ art, people, float }: { art: "alumni" | "chat" | "search"; people: StackPerson[]; float: string }) {
  const box = "relative flex h-full w-full items-center justify-center";
  if (art === "alumni") {
    return (
      <div className={box}>
        <span className="absolute grid h-[96px] w-[74px] -translate-x-[46px] rotate-[-9deg] place-items-center rounded-xl bg-white shadow-[0_10px_28px_-16px_rgba(15,18,20,0.28)]" aria-hidden>
          <GraduateGlyph className="h-11 w-11 text-black/[0.12]" />
        </span>
        <span className="absolute grid h-[96px] w-[74px] translate-x-[46px] rotate-[9deg] place-items-center rounded-xl bg-white shadow-[0_10px_28px_-16px_rgba(15,18,20,0.28)]" aria-hidden>
          <GraduateGlyph className="h-11 w-11 text-black/[0.12]" />
        </span>
        <span className="tns-float relative grid size-[92px] place-items-center rounded-[22px] bg-[#0a3c34] text-white shadow-[0_18px_36px_-14px_rgba(10,60,52,0.6)]" style={{ animationDelay: float }}>
          <GraduateGlyph className="h-[46px] w-[46px]" />
        </span>
      </div>
    );
  }
  if (art === "chat") {
    return (
      <div className={box}>
        <GhostCard className="left-4 top-2 w-[128px] -rotate-6" avatar={people[1]} lines={2} />
        <GhostCard className="bottom-3 right-3 w-[120px] rotate-3" avatar={people[2]} lines={2} />
        <span className="tns-float relative flex w-[204px] items-center gap-2.5 rounded-2xl bg-[#0a3c34] p-3 shadow-[0_20px_40px_-16px_rgba(10,60,52,0.6)]" style={{ animationDelay: float }}>
          <Avatar p={people[0]} className="h-10 w-10 shrink-0" ring="#e9439b" />
          <span className="flex flex-1 flex-col gap-2">
            <span className="h-2.5 w-full rounded-full bg-white/25" />
            <span className="h-2.5 w-2/3 rounded-full bg-white/20" />
          </span>
        </span>
      </div>
    );
  }
  return (
    <div className={box}>
      <GhostCard className="left-3 top-4 w-[108px] -rotate-6" lines={2} />
      <GhostCard className="bottom-3 right-2 w-[108px] rotate-6" lines={3} />
      <span className="tns-float relative flex w-[204px] items-center gap-3 rounded-2xl bg-[#0a3c34] p-3.5 shadow-[0_20px_40px_-16px_rgba(10,60,52,0.6)]" style={{ animationDelay: float }}>
        <span className="flex flex-1 flex-col gap-2">
          <span className="h-2.5 w-full rounded-full bg-white/25" />
          <span className="h-2.5 w-3/4 rounded-full bg-white/20" />
          <span className="h-2.5 w-1/2 rounded-full bg-white/15" />
        </span>
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-[#0a3c34] shadow-inner">
          <Search className="size-5" strokeWidth={2.6} />
        </span>
      </span>
    </div>
  );
}

export default async function DiscoverPage() {
  const ctx = await getSessionContext();
  const viewer = ctx ? { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId } : undefined;

  const [counts, experts, expertise, stories] = await Promise.all([
    discoverCounts(viewer),
    listFeaturedExperts(viewer),
    listExpertise(),
    getStories(),
  ]);

  const stackFor = (i: number): StackPerson[] => {
    const slice = experts.slice(i * 3, i * 3 + 3);
    return slice.length >= 3 ? slice : [...slice, ...experts].slice(0, 3);
  };

  const cards = [
    {
      key: "alumni",
      title: "Alumni",
      href: "/people",
      art: "alumni" as const,
      badge: { n: compactPlus(counts.alumni), color: "#39bde8" },
      position: "-bottom-3 start-4",
      tail: "-top-1 right-6",
      people: stackFor(0),
      raised: false,
      rise: "0.35s",
      pop: "0.85s",
      float: "0s",
    },
    {
      key: "qf-talents",
      title: "QF Talents",
      href: "/people",
      art: "chat" as const,
      badge: { n: compactPlus(counts.qfTalents), color: "#e9439b" },
      position: "-top-3 end-5",
      tail: "-bottom-1 left-8",
      people: stackFor(1),
      raised: true,
      rise: "0.45s",
      pop: "0.95s",
      float: "0.6s",
    },
    {
      key: "external",
      title: "External Experts",
      href: "/directory",
      art: "search" as const,
      badge: { n: compactPlus(counts.external), color: "#72c91e" },
      position: "-bottom-3 end-5",
      tail: "-top-1 left-8",
      people: stackFor(2),
      raised: false,
      rise: "0.55s",
      pop: "1.05s",
      float: "1s",
    },
  ];

  return (
    <div className="tns-hero -mx-6 -my-6" style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}>
      {/* Hero — two-tone dotted background: lighter above, slightly greyer behind
          the cards, with a soft transition between them. */}
      <section className="relative isolate px-6 pt-12 pb-14 text-center">
        {/* One continuous full-bleed light surface: spans the viewport and runs
            up behind the transparent nav so the top of the page reads as a
            single dotted plane (no boxed panel), then fades into the page
            surface below the cards. */}
        <div
          className="pointer-events-none absolute left-1/2 -z-20 w-screen -translate-x-1/2"
          style={{
            top: "-140px",
            bottom: "-24px",
            background: "linear-gradient(180deg,#f7f8fa 0%,#f6f7f9 54%,rgba(246,247,249,0) 100%)",
          }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute left-1/2 -z-10 w-screen -translate-x-1/2"
          style={{
            top: "-140px",
            bottom: "-24px",
            backgroundImage: "radial-gradient(rgba(17,17,17,0.05) 1px, transparent 1.5px)",
            backgroundSize: "18px 18px",
            maskImage: "linear-gradient(180deg,#000 0%,#000 54%,transparent 100%)",
            WebkitMaskImage: "linear-gradient(180deg,#000 0%,#000 54%,transparent 100%)",
          }}
          aria-hidden
        />

        <h1 className="tns-rise mx-auto max-w-[820px] text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.06] font-extrabold tracking-[-0.04em] text-[#111111]" style={{ animationDelay: "0.05s" }}>
          Discover Qatar Foundation&rsquo;s{" "}
          <span className="relative isolate inline-block px-2 pb-1 whitespace-nowrap">
            <span className="tns-draw absolute inset-0 -z-10" aria-hidden>
              <svg viewBox="0 0 340 84" preserveAspectRatio="none" className="h-full w-full">
                <path
                  d="M8,46 C60,32 130,30 196,32 C262,34 312,31 333,25 C337,42 335,55 330,70 C300,76 210,72 150,73 C96,74 46,76 11,71 C4,63 3,55 8,46 Z"
                  fill="#44d7ac"
                />
              </svg>
            </span>
            <span className="relative">Talent Network</span>
          </span>
        </h1>
        <p className="tns-rise mx-auto mt-5 max-w-[720px] text-[16px] leading-[1.55] text-[#5f6268]" style={{ animationDelay: "0.2s" }}>
          Thousands of experts, projects, facilities, and resources collaborating to advance
          research and technology
        </p>

        {/* Category cards — equal size, grey top panel, middle card raised. */}
        <div className="mx-auto mt-16 grid max-w-[1120px] grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 lg:items-start">
          {cards.map((c) => (
            <div key={c.key} className={`tns-rise ${c.raised ? "lg:-mt-[22px]" : ""}`} style={{ animationDelay: c.rise }}>
              <Link
                href={c.href}
                className="group relative block h-[300px] rounded-[28px] border border-black/[0.05] bg-white text-left shadow-[0_18px_45px_-20px_rgba(15,18,20,0.16)] transition-transform duration-300 hover:-translate-y-1.5"
              >
                {/* Grey visual panel */}
                <div className="relative">
                  <div className="h-[190px] overflow-hidden rounded-t-[27px] bg-[#f1f2f1] ring-1 ring-inset ring-black/[0.035]">
                    <CardArt art={c.art} people={c.people} float={c.float} />
                  </div>
                  <CountBadge
                    n={c.badge.n}
                    color={c.badge.color}
                    people={c.people}
                    position={c.position}
                    tail={c.tail}
                    delay={c.pop}
                  />
                </div>
                {/* White content */}
                <div className="px-5 pt-4">
                  <h3 className="text-[20px] leading-[1.2] font-bold text-[#111111]">{c.title}</h3>
                  <p className="mt-1.5 text-[14px] leading-[1.5] text-[#8d9096]">
                    Thousands of experts, projects, facilities, and resources
                  </p>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Expertise — rising globe with orbiting labels + inline skills reveal */}
      <ExpertiseExplorer expertise={expertise} />

      {/* Experts across the network — live carousel (3 at a time) */}
      <section className="px-6 pt-12 pb-6">
        <div className="mx-auto max-w-6xl">
          <ExpertsCarousel experts={experts} />
        </div>
      </section>

      {/* Qatar Foundation in motion */}
      <section className="px-6 pt-6 pb-14">
        <div className="mx-auto max-w-6xl">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#004c3f]" aria-hidden />
            <span className="text-xs font-bold tracking-[0.18em] text-[#8d9096] uppercase">
              Qatar Foundation in Motion
            </span>
          </div>
          <figure
            className="overflow-hidden rounded-[26px] bg-black shadow-[0_18px_45px_rgba(15,18,20,0.12)]"
            style={{ aspectRatio: "16 / 6.8" }}
          >
            <HlsVideo src={VIDEO_SRC} poster={VIDEO_POSTER} className="h-full w-full object-cover" />
          </figure>
        </div>
      </section>

      {/* Stories from Qatar Foundation — latest 3 from the curated feed */}
      <section className="px-6 pt-2 pb-16">
        <div className="mx-auto max-w-6xl">
          <StoriesGrid stories={stories} />
        </div>
      </section>
    </div>
  );
}

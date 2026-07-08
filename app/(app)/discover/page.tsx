import Link from "next/link";
import { GraduationCap, Search, Users, ChevronUp, Bot } from "lucide-react";

export const metadata = { title: "Discover · Qatar Foundation" };

// The QF TNS "Discover" home (client Figma concept). Rendered at /discover; the
// TNS floating nav points here. Uses the tns palette (deep green + mint) and
// Inter. Numbers/labels follow the concept.
const CARDS = [
  {
    key: "alumni",
    title: "Alumni",
    href: "/people",
    chip: { n: "100+", color: "#39a0dc" },
    art: "alumni" as const,
  },
  {
    key: "qf-talents",
    title: "QF Talents",
    href: "/people",
    chip: { n: "200+", color: "#3b3b3b" },
    art: "chat" as const,
  },
  {
    key: "all-talents",
    title: "All Talents",
    href: "/directory",
    chip: { n: "200+", color: "#ea4c97" },
    art: "cluster" as const,
  },
  {
    key: "external",
    title: "External Experts",
    href: "/directory",
    chip: { n: "300+", color: "#8ac152" },
    art: "search" as const,
  },
];

const EXPERTISE = [
  "PROGRESSIVE EDUCATION",
  "PRECISION HEALTH",
  "ALL",
  "SUSTAINABILITY & CLIMATE",
  "SOCIAL PROGRESS",
];

function CountChip({ n, color }: { n: string; color: string }) {
  return (
    <span
      className="absolute -top-4 inline-flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-2 text-xs font-bold text-white shadow-lg"
      style={{ background: color, insetInlineEnd: "1rem" }}
    >
      <span className="flex -space-x-2">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-5 rounded-full border-2 border-white/90"
            style={{ background: `hsl(${(i * 47 + 200) % 360} 30% 65%)` }}
          />
        ))}
      </span>
      {n}
    </span>
  );
}

function CardArt({ art }: { art: "alumni" | "chat" | "cluster" | "search" }) {
  const box = "relative flex h-[150px] items-center justify-center";
  if (art === "alumni") {
    return (
      <div className={box}>
        <div className="absolute h-[92px] w-[76px] -translate-x-8 rotate-[-8deg] rounded-xl bg-black/[0.04]" />
        <div className="absolute h-[92px] w-[76px] translate-x-8 rotate-[8deg] rounded-xl bg-black/[0.04]" />
        <div className="relative grid size-[86px] place-items-center rounded-2xl bg-[#0a3c34] text-white shadow-lg">
          <GraduationCap className="size-9" strokeWidth={1.8} />
        </div>
      </div>
    );
  }
  if (art === "chat") {
    return (
      <div className={box}>
        <div className="flex w-[210px] items-center gap-3 rounded-2xl bg-[#0a3c34] p-3 shadow-lg">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#ea4c97] text-white">
            <Users className="size-5" />
          </span>
          <span className="flex flex-1 flex-col gap-1.5">
            <span className="h-2 w-full rounded-full bg-white/25" />
            <span className="h-2 w-2/3 rounded-full bg-white/20" />
          </span>
        </div>
      </div>
    );
  }
  if (art === "cluster") {
    return (
      <div className={box}>
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span
              key={i}
              className="grid size-12 place-items-center rounded-xl text-white shadow"
              style={{ background: `hsl(${(i * 53 + 150) % 360} 24% 58%)` }}
            >
              <Users className="size-5 opacity-80" />
            </span>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={box}>
      <div className="flex w-[210px] items-center gap-3 rounded-2xl bg-[#0a3c34] p-4 shadow-lg">
        <span className="flex flex-1 flex-col gap-2">
          <span className="h-2.5 w-full rounded-full bg-white/25" />
          <span className="h-2.5 w-3/4 rounded-full bg-white/20" />
          <span className="h-2.5 w-1/2 rounded-full bg-white/15" />
        </span>
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-[#0a3c34]">
          <Search className="size-5" strokeWidth={2.4} />
        </span>
      </div>
    </div>
  );
}

// Deterministic dotted globe (front hemisphere), greenish, low opacity.
function globeDots() {
  const R = 220;
  const dots: { x: number; y: number; o: number }[] = [];
  for (let lat = -78; lat <= 78; lat += 7) {
    const rad = (lat * Math.PI) / 180;
    const y = R * Math.sin(rad);
    const rowR = R * Math.cos(rad);
    const count = Math.max(8, Math.round((rowR / R) * 46));
    for (let i = 0; i < count; i++) {
      const lon = (i / count) * 2 * Math.PI;
      const front = Math.cos(lon);
      if (front < -0.15) continue;
      dots.push({ x: rowR * Math.sin(lon), y, o: 0.1 + 0.32 * Math.max(0, front) });
    }
  }
  return dots;
}

export default function DiscoverPage() {
  const dots = globeDots();
  return (
    <div className="relative -mx-4 -my-6 overflow-hidden" style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}>
      {/* Hero */}
      <section className="relative px-6 pt-6 pb-2 text-center">
        <h1 className="mx-auto max-w-4xl text-[clamp(1.8rem,3.4vw,2.6rem)] font-bold tracking-[-0.02em] text-[#1a1a1a]">
          Discover our{" "}
          <span
            className="box-decoration-clone px-1"
            style={{
              backgroundImage: "linear-gradient(transparent 55%, #43e3a8aa 55%)",
            }}
          >
            Innovations and Resources
          </span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-[15px] font-medium text-[#8a8a8e]">
          Thousands of experts, projects, facilities, and resources collaborating to advance research
          and technology
        </p>

        {/* Category cards */}
        <div className="mx-auto mt-14 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CARDS.map((c) => (
            <Link
              key={c.key}
              href={c.href}
              className="group relative rounded-[22px] border border-black/[0.04] bg-white p-5 pt-8 text-left shadow-[0_1px_2px_rgba(16,40,34,0.04),0_22px_50px_-28px_rgba(16,48,40,0.22)] transition-transform duration-300 hover:-translate-y-1"
            >
              <CountChip n={c.chip.n} color={c.chip.color} />
              <CardArt art={c.art} />
              <h3 className="mt-3 text-lg font-bold text-[#1a1a1a]">{c.title}</h3>
              <p className="mt-1 text-sm text-[#8a8a8e]">Thousands of experts, projects, facilities,</p>
            </Link>
          ))}
        </div>

        {/* Pull tab */}
        <div className="mx-auto mt-8 flex w-fit items-center gap-2 rounded-full border border-black/5 bg-white px-5 py-2 text-[#8a8a8e] shadow-sm">
          <ChevronUp className="size-4" />
        </div>
      </section>

      {/* Explore by expertise */}
      <section className="relative px-6 pt-6 pb-24">
        <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-black/5 bg-white px-6 py-3 text-sm font-bold tracking-[0.06em] text-[#1a1a1a] shadow-sm">
          <Users className="size-4 text-[#39a0dc]" />
          EXPLORE BY EXPERTISE
        </div>

        {/* Expertise wheel over a dotted globe */}
        <div className="relative mx-auto mt-6 h-[360px] w-full max-w-4xl overflow-hidden">
          {/* dotted globe */}
          <svg
            viewBox="-260 -260 520 520"
            className="absolute left-1/2 top-8 h-[620px] w-[620px] -translate-x-1/2"
            aria-hidden
          >
            <circle cx="0" cy="0" r="222" fill="none" stroke="#0a3c34" strokeOpacity="0.08" />
            {dots.map((d, i) => (
              <circle key={i} cx={d.x} cy={d.y} r="1.7" fill="#1f8f6e" fillOpacity={d.o} />
            ))}
          </svg>

          {/* arc of expertise labels */}
          <div className="absolute inset-x-0 top-0 mx-auto h-[360px]">
            {EXPERTISE.map((label, i) => {
              const spread = 128; // degrees across the top arc
              const angle = -spread / 2 + (spread / (EXPERTISE.length - 1)) * i;
              return (
                <span
                  key={label}
                  className="absolute left-1/2 top-[190px] origin-bottom whitespace-nowrap rounded-full border border-black/5 bg-white/90 px-4 py-2 text-xs font-bold tracking-[0.06em] text-[#7a7a7e] shadow-sm backdrop-blur"
                  style={{ transform: `translateX(-50%) rotate(${angle}deg) translateY(-210px) rotate(${-angle}deg)` }}
                >
                  {label}
                </span>
              );
            })}
          </div>
        </div>
      </section>

      {/* Assistant mascot */}
      <div className="fixed bottom-6 right-6 z-30 grid size-14 place-items-center rounded-full bg-gradient-to-br from-[#1a1330] to-[#0a3c34] text-white shadow-[0_10px_30px_-6px_rgba(10,60,52,0.6)]">
        <Bot className="size-7" />
        <span className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-[#4f46e5]/40" />
        <span className="sr-only">Assistant</span>
      </div>
    </div>
  );
}

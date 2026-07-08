import Link from "next/link";
import { ChevronUp, GraduationCap, Search, Users } from "lucide-react";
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

export const metadata = { title: "Discover · Qatar Foundation" };

// The "Qatar Foundation in Motion" clip — the same Mux HLS stream the directory
// landing uses on every other theme (kept in sync; do not fork).
const VIDEO_SRC =
  "https://stream.mux.com/6lYrz00u1JmCIor01AZCy2lftv8BNsE0101Ev28IHSt78G4.m3u8";
const VIDEO_POSTER =
  "https://image.mux.com/6lYrz00u1JmCIor01AZCy2lftv8BNsE0101Ev28IHSt78G4/thumbnail.jpg?width=1920&height=1080&fit_mode=smartcrop";

// The Qatar Foundation Talent Networking Program landing (client TNS concept).
// Rendered at /discover; the floating capsule nav points here. All content is
// live from the directory database: hero counts, avatar stacks, the expertise
// list, and the experts carousel. Stories reuse the curated /inspiration feed.

// Compact count formatting per the client spec: 1200 -> "1.2k+", 234 -> "200+",
// 99 -> "99".
function compactPlus(n: number): string {
  if (n >= 1000) {
    const k = Math.floor(n / 100) / 10; // one decimal, rounded down
    return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k+`;
  }
  if (n >= 100) return `${Math.floor(n / 100) * 100}+`;
  return String(n);
}

type StackPerson = MarqueeExpert;

// A floating count badge: three overlapping live avatars + the count, with a
// small pointer tail. Colour and corner are set per hero card.
function CountBadge({
  n,
  color,
  people,
  position,
  tail,
}: {
  n: string;
  color: string;
  people: StackPerson[];
  position: string;
  tail: string;
}) {
  return (
    <span className={`absolute z-10 ${position}`}>
      <span
        className="relative inline-flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-1.5 text-xs font-bold text-white shadow-[0_10px_22px_-6px_rgba(15,18,20,0.4)]"
        style={{ background: color }}
      >
        <span className="flex -space-x-2">
          {people.slice(0, 3).map((p) => (
            <Portrait
              key={p.id}
              name={p.fullName}
              gender={p.gender}
              id={p.id}
              photoUrl={p.photoUrl}
              className="h-5 w-5 ring-2 ring-white"
            />
          ))}
        </span>
        {n}
        <span
          className={`absolute h-2.5 w-2.5 rotate-45 ${tail}`}
          style={{ background: color }}
          aria-hidden
        />
      </span>
    </span>
  );
}

// The three hero illustrations, matching the concept: a graduation badge, a
// message bubble, and a search box, all in QF deep green.
function CardArt({ art }: { art: "alumni" | "chat" | "search" }) {
  const box = "relative flex h-[168px] items-center justify-center";
  if (art === "alumni") {
    return (
      <div className={box}>
        <div className="absolute h-[104px] w-[84px] -translate-x-9 rotate-[-8deg] rounded-xl bg-black/[0.04]" />
        <div className="absolute h-[104px] w-[84px] translate-x-9 rotate-[8deg] rounded-xl bg-black/[0.04]" />
        <div className="relative grid size-[96px] place-items-center rounded-2xl bg-[#0a3c34] text-white shadow-lg">
          <GraduationCap className="size-10" strokeWidth={1.8} />
        </div>
      </div>
    );
  }
  if (art === "chat") {
    return (
      <div className={box}>
        <div className="flex w-[224px] items-center gap-3 rounded-2xl bg-[#0a3c34] p-3.5 shadow-lg">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#e9439b] text-white">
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
  return (
    <div className={box}>
      <div className="flex w-[224px] items-center gap-3 rounded-2xl bg-[#0a3c34] p-4 shadow-lg">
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

export default async function DiscoverPage() {
  const ctx = await getSessionContext();
  const viewer = ctx ? { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId } : undefined;

  const [counts, experts, expertise, stories] = await Promise.all([
    discoverCounts(viewer),
    listFeaturedExperts(viewer),
    listExpertise(),
    getStories(),
  ]);

  // Avatar stacks: three distinct slices of the live featured experts, falling
  // back to the first few when the directory is small.
  const stackFor = (i: number): StackPerson[] => {
    const slice = experts.slice(i * 3, i * 3 + 3);
    return slice.length ? slice : experts.slice(0, 3);
  };

  const cards = [
    {
      key: "alumni",
      title: "Alumni",
      href: "/people",
      art: "alumni" as const,
      badge: { n: compactPlus(counts.alumni), color: "#39bde8" },
      position: "-bottom-3 start-4",
      tail: "-bottom-1 left-6",
      people: stackFor(0),
    },
    {
      key: "qf-talents",
      title: "QF Talents",
      href: "/people",
      art: "chat" as const,
      badge: { n: compactPlus(counts.qfTalents), color: "#e9439b" },
      position: "-top-3 end-4",
      tail: "-bottom-1 right-8",
      people: stackFor(1),
    },
    {
      key: "external",
      title: "External Experts",
      href: "/directory",
      art: "search" as const,
      badge: { n: compactPlus(counts.external), color: "#72c91e" },
      position: "-bottom-3 end-4",
      tail: "-bottom-1 right-8",
      people: stackFor(2),
    },
  ];

  const marquee: MarqueeExpert[] = experts;

  return (
    <div
      className="-mx-6 -my-6 overflow-hidden"
      style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
    >
      {/* Hero */}
      <section className="px-6 pt-12 pb-10 text-center">
        <h1 className="mx-auto max-w-[780px] text-[clamp(2rem,3.4vw,3rem)] leading-[1.05] font-extrabold tracking-[-0.04em] text-[#111111]">
          Discover Qatar Foundation&rsquo;s{" "}
          <span
            className="box-decoration-clone inline-block px-1 whitespace-nowrap"
            style={{ backgroundImage: "linear-gradient(transparent 58%, #44d7ac 58%)" }}
          >
            Talent Network
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-[680px] text-[16px] leading-[1.55] text-[#5f6268]">
          Thousands of experts, projects, facilities, and resources collaborating to advance
          research and technology
        </p>

        {/* Category cards */}
        <div className="mx-auto mt-16 grid max-w-5xl gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c, i) => (
            <Link
              key={c.key}
              href={c.href}
              className={`group relative rounded-[28px] border border-black/[0.04] bg-white p-6 pt-7 text-left shadow-[0_18px_45px_rgba(15,18,20,0.08)] transition-transform duration-300 hover:-translate-y-1 ${
                i === 1 ? "lg:-translate-y-2.5 lg:hover:-translate-y-3.5" : ""
              }`}
            >
              <div className="relative">
                <CardArt art={c.art} />
                <CountBadge
                  n={c.badge.n}
                  color={c.badge.color}
                  people={c.people}
                  position={c.position}
                  tail={c.tail}
                />
              </div>
              <h3 className="mt-5 text-[22px] leading-[1.2] font-bold text-[#111111]">{c.title}</h3>
              <p className="mt-1.5 text-[15px] leading-[1.5] text-[#8d9096]">
                Thousands of experts, projects, facilities, and resources
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Expertise — live taxonomy, white band */}
      {expertise.length > 0 && (
        <section className="border-y border-[color:var(--border)] bg-white">
          <div className="mx-auto max-w-6xl px-6 py-9">
            <div className="mb-5 flex items-center gap-2 text-[15px] font-semibold text-[#111111]">
              Expertise
              <ChevronUp className="h-4 w-4 text-[#8d9096]" aria-hidden />
            </div>
            <div className="flex flex-wrap gap-3.5">
              {expertise.map((e) => (
                <Link
                  key={e.id}
                  href={`/directory?q=${encodeURIComponent(e.name)}`}
                  className="inline-flex h-[42px] items-center rounded-full border border-[color:var(--border)] bg-white px-[22px] text-[16px] text-[#85888f] transition-colors hover:border-[#0a3c34]/40 hover:text-[#0a3c34]"
                >
                  {e.name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Experts across the network — live carousel (3 at a time) */}
      <section className="px-6 pt-12 pb-6">
        <div className="mx-auto max-w-6xl">
          <ExpertsCarousel experts={marquee} />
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

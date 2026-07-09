"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Users } from "lucide-react";

// The five orbiting expertise areas (client concept — NOT database-driven).
const ORBIT_LABELS = [
  "PRECISION HEALTH",
  "EDUCATION",
  "ARTIFICIAL INTELLIGENCE",
  "SUSTAINABILITY & CLIMATE",
  "SOCIAL PROGRESS",
];

// Deterministic front-hemisphere dot texture for the globe (mint, faint).
// Values are rounded so server and client render byte-identical attribute
// strings (raw doubles serialize differently and trip a hydration mismatch).
function globeDots() {
  const R = 392;
  const cx = 410;
  const cy = 410;
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  const dots: { x: number; y: number; o: number }[] = [];
  for (let lat = -84; lat <= 84; lat += 6) {
    const rad = (lat * Math.PI) / 180;
    const y = R * Math.sin(rad);
    const rowR = R * Math.cos(rad);
    const count = Math.max(10, Math.round((rowR / R) * 60));
    for (let i = 0; i < count; i++) {
      const lon = (i / count) * 2 * Math.PI;
      const front = Math.cos(lon);
      if (front < -0.1) continue;
      dots.push({ x: r3(cx + rowR * Math.sin(lon)), y: r3(cy + y), o: r3(0.12 + 0.34 * Math.max(0, front)) });
    }
  }
  return dots;
}

// The QF expertise section: a rising dotted globe with slowly orbiting category
// labels, an "Explore by expertise" toggle, and the full (database-driven)
// skills list revealed inline underneath. Recreated in CSS/SVG per the concept.
export function ExpertiseExplorer({ expertise }: { expertise: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const dots = globeDots();

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#f6faf8] to-[#eef5f1] pt-10 pb-4">
      {/* Explore toggle */}
      <div className="relative z-20 flex justify-center">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="inline-flex h-[54px] items-center gap-2.5 rounded-full border border-black/[0.04] bg-white px-7 text-[13px] font-bold tracking-[0.14em] text-[#111111] uppercase shadow-[0_10px_30px_-10px_rgba(15,18,20,0.22)] transition-transform hover:-translate-y-0.5"
        >
          <Users className="h-4 w-4 text-[#39bde8]" aria-hidden />
          {open ? "Hide expertise" : "Explore by expertise"}
        </button>
      </div>

      {/* Globe + orbiting labels */}
      <div className="relative mx-auto h-[430px] w-full max-w-[1120px]">
        {/* thin orbit rings */}
        <svg
          viewBox="0 0 820 820"
          className="tns-orbit-ring absolute top-[118px] left-1/2 h-[820px] w-[820px] -translate-x-1/2"
          aria-hidden
        >
          <ellipse cx="410" cy="410" rx="404" ry="150" fill="none" stroke="#1f8f6e" strokeOpacity="0.14" />
          <ellipse cx="410" cy="410" rx="404" ry="300" fill="none" stroke="#1f8f6e" strokeOpacity="0.1" />
        </svg>

        {/* dotted globe (rises from below the fold) */}
        <svg
          viewBox="0 0 820 820"
          className="absolute top-[118px] left-1/2 h-[820px] w-[820px] -translate-x-1/2"
          aria-hidden
        >
          <defs>
            <radialGradient id="tns-globe-fill" cx="42%" cy="34%" r="70%">
              <stop offset="0%" stopColor="#eafaf3" />
              <stop offset="60%" stopColor="#d7f2e6" />
              <stop offset="100%" stopColor="#c3e9d7" />
            </radialGradient>
            <clipPath id="tns-globe-clip">
              <circle cx="410" cy="410" r="394" />
            </clipPath>
          </defs>
          <circle cx="410" cy="410" r="394" fill="url(#tns-globe-fill)" fillOpacity="0.55" />
          <circle cx="410" cy="410" r="394" fill="none" stroke="#1f8f6e" strokeOpacity="0.14" />
          <g clipPath="url(#tns-globe-clip)">
            <g className="tns-globe-spin" style={{ transformOrigin: "410px 410px" }}>
              {dots.map((d, i) => (
                <circle key={i} cx={d.x} cy={d.y} r="1.8" fill="#1f8f6e" fillOpacity={d.o} />
              ))}
              {/* meridian lines for a subtle rotating-globe read */}
              {[80, 200, 320].map((rx, i) => (
                <ellipse key={i} cx="410" cy="410" rx={rx} ry="394" fill="none" stroke="#1f8f6e" strokeOpacity="0.09" />
              ))}
            </g>
            <line x1="16" y1="410" x2="804" y2="410" stroke="#1f8f6e" strokeOpacity="0.08" />
          </g>
        </svg>

        {/* floating particles */}
        {[
          { left: "24%", top: "42%", d: "0s" },
          { left: "72%", top: "34%", d: "1.5s" },
          { left: "38%", top: "22%", d: "3s" },
          { left: "62%", top: "52%", d: "2.2s" },
          { left: "50%", top: "16%", d: "0.8s" },
        ].map((p, i) => (
          <span
            key={i}
            className="tns-particle absolute h-1.5 w-1.5 rounded-full bg-[#1f8f6e]/40"
            style={{ left: p.left, top: p.top, animationDelay: p.d }}
            aria-hidden
          />
        ))}

        {/* orbiting category labels: a ring centred on the globe centre, gently
            swaying so all five stay in the visible upper arc. */}
        <div className="tns-orbit pointer-events-none absolute left-1/2 top-[528px] h-0 w-0" aria-hidden>
          {ORBIT_LABELS.map((label, i) => {
            const angle = -70 + (140 / (ORBIT_LABELS.length - 1)) * i; // -70..70 across the top
            return (
              <span
                key={label}
                className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black/[0.04] bg-white px-4 py-2 text-[12px] font-bold tracking-[0.08em] whitespace-nowrap text-[#7a7e84] uppercase shadow-[0_8px_22px_-10px_rgba(15,18,20,0.25)]"
                style={{ transform: `rotate(${angle}deg) translateY(-445px) rotate(0deg)` }}
              >
                {label}
              </span>
            );
          })}
        </div>
      </div>

      {/* Expandable skills — revealed inline, database-driven */}
      <div
        className="grid transition-[grid-template-rows] duration-500 ease-out"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <div
            className={`mx-auto mt-6 max-w-6xl rounded-t-[28px] border-t border-[color:var(--border)] bg-white px-6 py-9 transition-opacity duration-500 sm:px-9 ${
              open ? "opacity-100" : "opacity-0"
            }`}
          >
            <div className="mb-6 flex items-center gap-2 text-[15px] font-semibold text-[#111111]">
              Expertise
              <ChevronDown className="h-4 w-4 text-[#8d9096]" aria-hidden />
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-[18px]">
              {expertise.map((e) => (
                <Link
                  key={e.id}
                  href={`/directory?q=${encodeURIComponent(e.name)}`}
                  tabIndex={open ? 0 : -1}
                  className="inline-flex h-[54px] items-center rounded-full border border-[#e4e5e2] bg-white px-6 text-[18px] text-[#777b82] transition-colors hover:border-[#0a3c34]/40 hover:text-[#0a3c34]"
                >
                  {e.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

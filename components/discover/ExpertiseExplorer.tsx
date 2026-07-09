"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Users } from "lucide-react";

// The five orbiting expertise areas (client concept — NOT database-driven).
// Ordered left-to-right across the top arc; AI sits at top centre.
const ORBIT_LABELS = [
  { text: "SUSTAINABILITY & CLIMATE", angle: -66 },
  { text: "PRECISION HEALTH", angle: -34 },
  { text: "ARTIFICIAL INTELLIGENCE", angle: 0 },
  { text: "EDUCATION", angle: 34 },
  { text: "SOCIAL PROGRESS", angle: 66 },
];

const ORBIT_R = 530; // label orbit radius (px)

// Deterministic front-hemisphere dot texture (rounded so SSR/CSR match).
function globeDots() {
  const R = 468;
  const c = 500;
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const dots: { x: number; y: number; o: number }[] = [];
  for (let lat = -82; lat <= 82; lat += 5) {
    const rad = (lat * Math.PI) / 180;
    const y = R * Math.sin(rad);
    const rowR = R * Math.cos(rad);
    const count = Math.max(14, Math.round((rowR / R) * 84));
    for (let i = 0; i < count; i++) {
      const lon = (i / count) * 2 * Math.PI;
      const front = Math.cos(lon);
      if (front < -0.08) continue;
      dots.push({ x: r2(c + rowR * Math.sin(lon)), y: r2(c + y), o: r2(0.14 + 0.34 * Math.max(0, front)) });
    }
  }
  return dots;
}

// A small deterministic network (nodes + connecting lines) laid over the sphere.
const NODES = [
  [500, 120], [640, 200], [760, 330], [820, 500], [700, 640],
  [560, 720], [400, 700], [280, 560], [250, 380], [360, 230],
  [500, 420], [610, 470], [430, 520],
] as const;
const LINKS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 0],
  [10, 1], [10, 3], [10, 9], [11, 2], [11, 4], [12, 6], [12, 8], [10, 11], [10, 12],
] as const;

// A translucent mint data-globe recreated in SVG (no image asset). Slowly spins.
function DataGlobe() {
  const dots = globeDots();
  return (
    <svg viewBox="0 0 1000 1000" className="h-full w-full" aria-hidden>
      <defs>
        <radialGradient id="tns-sphere" cx="42%" cy="34%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="46%" stopColor="#e8f7f0" />
          <stop offset="100%" stopColor="#cdeee0" />
        </radialGradient>
        <radialGradient id="tns-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#44d7ac" stopOpacity="0.22" />
          <stop offset="70%" stopColor="#44d7ac" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#44d7ac" stopOpacity="0" />
        </radialGradient>
        <clipPath id="tns-sphere-clip">
          <circle cx="500" cy="500" r="470" />
        </clipPath>
      </defs>

      {/* soft glow halo */}
      <circle cx="500" cy="500" r="500" fill="url(#tns-glow)" />
      {/* sphere body */}
      <circle cx="500" cy="500" r="470" fill="url(#tns-sphere)" fillOpacity="0.9" />
      <circle cx="500" cy="500" r="470" fill="none" stroke="#1f8f6e" strokeOpacity="0.16" />

      <g clipPath="url(#tns-sphere-clip)">
        {/* latitude lines (static) */}
        {[-330, -170, 0, 170, 330].map((dy, i) => (
          <ellipse key={i} cx="500" cy={500 + dy} rx={Math.sqrt(Math.max(1, 470 * 470 - dy * dy))} ry="26" fill="none" stroke="#1f8f6e" strokeOpacity="0.09" />
        ))}
        {/* spinning group: dot texture + longitude lines */}
        <g className="tns-globe-spin" style={{ transformOrigin: "500px 500px" }}>
          {dots.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r="2.1" fill="#1f8f6e" fillOpacity={d.o} />
          ))}
          {[110, 260, 400].map((rx, i) => (
            <ellipse key={i} cx="500" cy="500" rx={rx} ry="470" fill="none" stroke="#1f8f6e" strokeOpacity="0.08" />
          ))}
        </g>
        {/* network overlay (static, faint) */}
        <g stroke="#1f8f6e" strokeOpacity="0.16" strokeWidth="1">
          {LINKS.map(([a, b], i) => (
            <line key={i} x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]} />
          ))}
        </g>
        {NODES.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 4 : 2.6} fill="#1f8f6e" fillOpacity="0.5" />
        ))}
        {/* top light bloom */}
        <ellipse cx="430" cy="300" rx="230" ry="150" fill="#ffffff" fillOpacity="0.35" />
      </g>
    </svg>
  );
}

// The QF expertise section: a huge mint data-globe rising from below on the
// page's own surface (no white box), with five expertise labels orbiting
// clockwise, and the full database-driven skills list revealed inline.
export function ExpertiseExplorer({ expertise }: { expertise: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      {/* Continuous page surface (full-bleed light + dots + mint glow) — no box */}
      <div
        className="pointer-events-none absolute left-1/2 top-[-40px] -z-20 h-[720px] w-screen -translate-x-1/2"
        style={{
          background: "linear-gradient(180deg,#f6f7f9 0%,#f6f7f9 62%,rgba(246,247,249,0) 100%)",
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute left-1/2 top-[-40px] -z-10 h-[720px] w-screen -translate-x-1/2"
        style={{
          backgroundImage: "radial-gradient(rgba(17,17,17,0.05) 1px, transparent 1.5px)",
          backgroundSize: "18px 18px",
          maskImage: "linear-gradient(180deg,#000 0%,#000 62%,transparent 100%)",
          WebkitMaskImage: "linear-gradient(180deg,#000 0%,#000 62%,transparent 100%)",
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute left-1/2 top-[-40px] -z-10 h-[720px] w-screen -translate-x-1/2"
        style={{ background: "radial-gradient(circle at 50% 72%, rgba(68,215,172,0.20), transparent 46%)" }}
        aria-hidden
      />

      {/* Explore toggle */}
      <div className="relative z-20 flex justify-center pt-8">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="inline-flex h-[58px] items-center gap-3 rounded-full bg-white px-[42px] text-[15px] font-extrabold tracking-[0.20em] text-[#111111] uppercase shadow-[0_18px_42px_rgba(15,18,20,0.10)] transition-transform hover:-translate-y-0.5"
        >
          <Users className="h-[18px] w-[18px] text-[#39bde8]" aria-hidden />
          {open ? "Hide expertise" : "Explore by expertise"}
        </button>
      </div>

      {/* Globe stage: crops the huge globe rising from below and its orbit */}
      <div className="relative h-[540px] overflow-hidden">
        <div className="absolute bottom-[-660px] left-1/2 h-[1200px] w-[1200px] -translate-x-1/2">
          <DataGlobe />
          {/* clockwise label orbit centred on the globe centre */}
          <div className="tns-lblring absolute inset-0">
            {ORBIT_LABELS.map((l) => (
              <div
                key={l.text}
                className="absolute left-1/2 top-1/2"
                style={{ transform: `translate(-50%,-50%) rotate(${l.angle}deg) translateY(-${ORBIT_R}px)` }}
              >
                <div className="tns-lblcounter">
                  <div style={{ transform: `rotate(${-l.angle}deg)` }}>
                    <span className="inline-block rounded-full border border-[#e8eae8] bg-white px-7 py-3.5 text-[15px] font-extrabold tracking-[0.08em] whitespace-nowrap text-[#7e8288] uppercase shadow-[0_14px_34px_rgba(15,18,20,0.10)]">
                      {l.text}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Expandable skills — revealed inline, database-driven */}
      <div
        className="relative z-10 grid transition-[grid-template-rows] duration-500 ease-out"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <div
            className={`mx-auto mt-4 max-w-6xl rounded-[28px] border border-[color:var(--border)] bg-white px-6 py-9 transition-opacity duration-500 sm:px-9 ${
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
                  className="inline-flex h-[54px] items-center rounded-full border border-[#e4e5e2] bg-white px-7 text-[18px] text-[#777b82] transition-colors hover:border-[#0a3c34]/40 hover:text-[#0a3c34]"
                >
                  {e.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

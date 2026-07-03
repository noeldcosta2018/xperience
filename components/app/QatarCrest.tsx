// Qatar-style institutional crest used as the shared emblem for every
// organization in the directory. A maroon roundel with a white maritime
// emblem: crossed sabres, a dhow under a lateen sail, and water — a simplified,
// respectful rendition sized to read at avatar scale. Drop an official PNG in
// public/ and swap OrgMonogram to it if an exact mark is required.
export function QatarCrest({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg ${className}`}
      style={{ background: "linear-gradient(160deg, #8d1a3f 0%, #7a1230 100%)" }}
      role="img"
      aria-label="Qatar Foundation organization"
    >
      <svg viewBox="0 0 64 64" className="h-[82%] w-[82%]" fill="none" aria-hidden>
        {/* seal ring */}
        <circle cx="32" cy="32" r="27" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" />
        {/* crossed sabres (base) */}
        <g
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
          strokeOpacity="0.95"
        >
          <path d="M31 49 C 31 40 24 29 16 23" />
          <path d="M33 49 C 33 40 40 29 48 23" />
          {/* cross-guards */}
          <path d="M27 47 L 37 47" strokeWidth="2" />
        </g>
        {/* dhow hull */}
        <path
          d="M18 39 Q 32 48 46 39 L 42.5 41.5 Q 32 44 21.5 41.5 Z"
          fill="#ffffff"
        />
        {/* mast + lateen sail */}
        <g fill="#ffffff">
          <rect x="31.2" y="15" width="1.6" height="24" rx="0.8" />
          <path d="M32 15 C 43 21 43 33 32 37 Z" />
        </g>
        {/* water */}
        <g stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round" fill="none">
          <path d="M17 45 q 4 2.4 7.5 0 t 7.5 0 t 7.5 0" />
        </g>
      </svg>
    </span>
  );
}

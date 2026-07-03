import { EDGES, NODES, VIEW_H, VIEW_W, nodeById } from "./field-data";

// The relationship graph rendered in one of two treatments:
//  - "base"   : dim, sparse, unlabeled — the resting field
//  - "reveal" : illuminated nodes, coral pathways, contextual labels
// Both share the same coordinates so the reveal aligns under the cursor mask.
// Colors are fixed (the field is always the dark midnight environment).
const CORAL = "#ff5a36";
const TURQ = "#4fe3c1";
const INK = "#f2f0ec";

export function FieldGraph({ variant }: { variant: "base" | "reveal" }) {
  const reveal = variant === "reveal";

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden
    >
      <defs>
        <filter id="xp-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={reveal ? 5 : 2} result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* faint institutional contours */}
      <g fill="none" stroke={TURQ} strokeWidth={1} opacity={reveal ? 0.14 : 0.07}>
        <path d="M -40 470 C 260 400, 520 520, 820 430 S 1240 360, 1260 380" />
        <path d="M 120 120 C 360 60, 560 180, 900 110 S 1220 60, 1260 90" opacity={0.6} />
      </g>

      {/* edges */}
      <g strokeLinecap="round">
        {EDGES.map((e, idx) => {
          const a = nodeById(e.a);
          const b = nodeById(e.b);
          const coral = reveal && e.coral;
          return (
            <line
              key={idx}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={coral ? CORAL : TURQ}
              strokeWidth={reveal ? (coral ? 1.6 : 1) : 0.75}
              opacity={reveal ? (coral ? 0.7 : 0.34) : 0.13}
            />
          );
        })}
      </g>

      {/* nodes */}
      <g>
        {NODES.map((n) => {
          const isCoral = n.id === "gc2" || n.id === "strategic";
          const color = isCoral ? CORAL : TURQ;
          if (!reveal) {
            return <circle key={n.id} cx={n.x} cy={n.y} r={n.big ? 3 : 2} fill={TURQ} opacity={0.4} />;
          }
          return (
            <g key={n.id} filter="url(#xp-glow)">
              <circle cx={n.x} cy={n.y} r={n.big ? 16 : 10} fill={color} opacity={0.14} />
              <circle cx={n.x} cy={n.y} r={n.big ? 5 : 3.5} fill={color} />
            </g>
          );
        })}
      </g>

      {/* labels (reveal only) */}
      {reveal && (
        <g
          fill={INK}
          fontFamily="var(--font-sans), system-ui, sans-serif"
          fontSize={16}
          fontWeight={500}
        >
          {NODES.filter((n) => n.label).map((n) => {
            const rightEdge = n.x > VIEW_W - 260;
            const anchor = rightEdge ? "end" : "start";
            const dx = rightEdge ? -14 : 14;
            return (
              <g key={n.id}>
                <line
                  x1={n.x}
                  y1={n.y}
                  x2={n.x + (rightEdge ? -10 : 10)}
                  y2={n.y}
                  stroke={INK}
                  strokeWidth={1}
                  opacity={0.4}
                />
                <text x={n.x + dx} y={n.y + 5} textAnchor={anchor} opacity={0.9}>
                  {n.label}
                </text>
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
}

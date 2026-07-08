import type { CSSProperties } from "react";

// The Qatar Foundation tree mark (client TNS design): a filled, broad leafy
// canopy on a split trunk with a ground line. Uses currentColor so it can render
// deep green (logo) or faint white (watermark). Swap this for the exact Figma
// SVG by replacing the paths below if a vector export is supplied.
export function QfTree({
  className,
  style,
  title,
}: {
  className?: string;
  style?: CSSProperties;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 140 100"
      className={className}
      style={style}
      fill="currentColor"
      role={title ? "img" : "presentation"}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {/* ground line */}
      <ellipse cx="70" cy="90" rx="46" ry="3.4" />
      {/* split trunk */}
      <path d="M64 54 L61 78 C61 83 56 86 51 89 L58 89 C64 85 66 79 70 68 C74 79 76 85 82 89 L89 89 C84 86 79 83 79 78 L76 54 Z" />
      {/* leafy canopy — overlapping blobs read as foliage */}
      <g>
        <circle cx="70" cy="40" r="23" />
        <circle cx="45" cy="44" r="17" />
        <circle cx="29" cy="40" r="13" />
        <circle cx="18" cy="42" r="9" />
        <circle cx="95" cy="42" r="18" />
        <circle cx="112" cy="40" r="13" />
        <circle cx="123" cy="42" r="9" />
        <circle cx="55" cy="24" r="14" />
        <circle cx="85" cy="24" r="14" />
        <circle cx="70" cy="18" r="12" />
        <circle cx="52" cy="52" r="14" />
        <circle cx="88" cy="52" r="14" />
        <circle cx="70" cy="54" r="16" />
      </g>
    </svg>
  );
}

// Theme model for the Xperience theme system. Each theme is a distinct
// presentation of the same app (see docs/xperience-theme-redesign.md). The theme
// lives on <html data-theme="…">, with .dark synced for dark themes and a
// data-surface hint so glass/editorial card styling is shared across the
// network-field and photo-hero variants.

export type ThemeId =
  | "classic"
  | "signal-dark"
  | "signal-light"
  | "cobalt"
  | "horizon-dark"
  | "horizon-light"
  | "dxc"
  | "tns";

export type ThemePreview = {
  bg: string;
  surface: string;
  surfaceBorder: string;
  text: string;
  teal: string;
  action: string; // CTA fill
  actionInk: string; // CTA text
  image?: string; // photo-hero themes show a thumbnail instead of a flat bg
};

export type Surface = "classic" | "glass" | "editorial" | "cobalt" | "dxc" | "tns";

export const SURFACE: Record<ThemeId, Surface> = {
  classic: "classic",
  "signal-dark": "glass",
  "signal-light": "editorial",
  cobalt: "cobalt",
  "horizon-dark": "glass",
  "horizon-light": "editorial",
  dxc: "dxc",
  tns: "tns",
};

export const THEMES: {
  id: ThemeId;
  label: string;
  dark: boolean;
  blurb: string;
  preview: ThemePreview;
}[] = [
  {
    id: "classic",
    label: "Classic",
    dark: true,
    blurb: "The current directory",
    preview: {
      bg: "#131315", surface: "#1c1c20", surfaceBorder: "#2f2f34",
      text: "#f2f0ec", teal: "#4fe3c1", action: "#ff5a36", actionInk: "#131315",
    },
  },
  {
    id: "signal-dark",
    label: "Signal Dark",
    dark: true,
    blurb: "Cinematic glass",
    preview: {
      bg: "#0b0c10", surface: "rgba(255,255,255,0.06)", surfaceBorder: "rgba(255,255,255,0.18)",
      text: "#eef1f6", teal: "#45e0c4", action: "#ff5a36", actionInk: "#0b0c10",
    },
  },
  {
    id: "signal-light",
    label: "Signal Light",
    dark: false,
    blurb: "Editorial ivory",
    preview: {
      bg: "#eef2f8", surface: "#ffffff", surfaceBorder: "#e3e8f0",
      text: "#0f2038", teal: "#0f9d8a", action: "#ff5a36", actionInk: "#ffffff",
    },
  },
  {
    id: "cobalt",
    label: "Cobalt Intelligence",
    dark: true,
    blurb: "Saturated atmosphere",
    preview: {
      bg: "#12205a", surface: "#16265f", surfaceBorder: "#33436a",
      text: "#eaf0fb", teal: "#5ce0cf", action: "#e6ecf8", actionInk: "#12205a",
    },
  },
  {
    id: "horizon-dark",
    label: "Horizon Dark",
    dark: true,
    blurb: "Campus hero, cinematic",
    preview: {
      bg: "#0b0c10", surface: "rgba(255,255,255,0.08)", surfaceBorder: "rgba(255,255,255,0.2)",
      text: "#ffffff", teal: "#45e0c4", action: "#ff5a36", actionInk: "#0b0c10",
      image: "/hero-campus.jpg",
    },
  },
  {
    id: "horizon-light",
    label: "Horizon Light",
    dark: false,
    blurb: "Campus hero, editorial",
    preview: {
      bg: "#eef2f8", surface: "#ffffff", surfaceBorder: "#e3e8f0",
      text: "#0f2038", teal: "#0f9d8a", action: "#ff5a36", actionInk: "#ffffff",
      image: "/hero-campus.jpg",
    },
  },
  {
    id: "dxc",
    label: "DXC",
    dark: false,
    blurb: "Cream canvas, brand gradient",
    preview: {
      bg: "#f3f0ea", surface: "#ffffff", surfaceBorder: "#e2ddd3",
      text: "#17162b", teal: "#6399f0", action: "#141329", actionInk: "#ffffff",
    },
  },
  {
    id: "tns",
    label: "QF TNS Light",
    dark: false,
    blurb: "Qatar Foundation concept, deep green",
    preview: {
      bg: "#ebebec", surface: "#ffffff", surfaceBorder: "#e4e4e6",
      text: "#1a1a1a", teal: "#43e3a8", action: "#0a3c34", actionInk: "#ffffff",
    },
  },
];

const KEY = "xp-theme";
const VALID: ThemeId[] = [
  "classic", "signal-dark", "signal-light", "cobalt", "horizon-dark", "horizon-light", "dxc", "tns",
];

export function isDarkTheme(id: ThemeId): boolean {
  return id !== "signal-light" && id !== "horizon-light" && id !== "dxc" && id !== "tns";
}

export function currentTheme(): ThemeId {
  if (typeof document === "undefined") return "classic";
  const t = document.documentElement.getAttribute("data-theme") as ThemeId | null;
  return t && VALID.includes(t) ? t : "classic";
}

export function applyTheme(id: ThemeId): void {
  const el = document.documentElement;
  el.setAttribute("data-theme", id);
  el.setAttribute("data-surface", SURFACE[id]);
  if (isDarkTheme(id)) el.classList.add("dark");
  else el.classList.remove("dark");
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* storage unavailable — the choice still applies for the session */
  }
  window.dispatchEvent(new Event("xp-theme-change"));
}

// External store for useSyncExternalStore: fires on data-theme mutation and on
// our own change event.
export function subscribeTheme(onChange: () => void): () => void {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.addEventListener("xp-theme-change", onChange);
  return () => {
    obs.disconnect();
    window.removeEventListener("xp-theme-change", onChange);
  };
}

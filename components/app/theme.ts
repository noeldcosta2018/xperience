// Theme model for the Xperience four-theme system. Each theme is a distinct
// presentation of the same app (see docs/xperience-theme-redesign.md). The theme
// lives on <html data-theme="…">, with .dark kept in sync for the three dark
// themes so the shadcn `dark:` utilities stay correct.

export type ThemeId = "classic" | "signal-dark" | "signal-light" | "cobalt";

export type ThemePreview = {
  bg: string;
  surface: string;
  surfaceBorder: string;
  text: string;
  teal: string;
  action: string; // CTA fill
  actionInk: string; // CTA text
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
];

const KEY = "xp-theme";

export function isDarkTheme(id: ThemeId): boolean {
  return id !== "signal-light";
}

export function currentTheme(): ThemeId {
  if (typeof document === "undefined") return "classic";
  const t = document.documentElement.getAttribute("data-theme");
  return t === "signal-dark" || t === "signal-light" || t === "cobalt" ? t : "classic";
}

export function applyTheme(id: ThemeId): void {
  const el = document.documentElement;
  el.setAttribute("data-theme", id);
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

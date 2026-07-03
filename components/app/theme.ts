// Shared theme model for the Xperience three-theme system. The theme lives on
// <html data-theme="…"> (with .dark kept in sync for the two dark themes so the
// shadcn `dark:` utilities stay correct). See docs/theme-plan.md.

export type ThemeId = "obsidian" | "dawn" | "midnight";

export type ThemePreview = {
  bg: string;
  surface: string;
  text: string;
  teal: string;
  coral: string;
};

export const THEMES: {
  id: ThemeId;
  label: string;
  dark: boolean;
  blurb: string;
  preview: ThemePreview;
}[] = [
  {
    id: "obsidian",
    label: "Obsidian",
    dark: true,
    blurb: "Immersive near-black",
    preview: { bg: "#131315", surface: "#1c1c20", text: "#f2f0ec", teal: "#4fe3c1", coral: "#ff5a36" },
  },
  {
    id: "dawn",
    label: "Dawn",
    dark: false,
    blurb: "Quiet editorial light",
    preview: { bg: "#f7f5f2", surface: "#ffffff", text: "#142033", teal: "#0c7d69", coral: "#ff5a36" },
  },
  {
    id: "midnight",
    label: "Midnight",
    dark: true,
    blurb: "Cinematic cobalt",
    preview: { bg: "#0a1020", surface: "#182238", text: "#eaf0fb", teal: "#5ce0cf", coral: "#ff5a36" },
  },
];

const KEY = "xp-theme";
const DARK_KEY = "xp-theme-dark";

export function isDarkTheme(id: ThemeId): boolean {
  return id !== "dawn";
}

export function currentTheme(): ThemeId {
  if (typeof document === "undefined") return "obsidian";
  const t = document.documentElement.getAttribute("data-theme");
  return t === "dawn" || t === "midnight" ? t : "obsidian";
}

// The user's most recent dark theme, so the sun/moon shortcut can return to it
// from Dawn. Defaults to Obsidian.
export function lastDarkTheme(): ThemeId {
  try {
    const d = localStorage.getItem(DARK_KEY);
    if (d === "obsidian" || d === "midnight") return d;
  } catch {
    /* storage unavailable */
  }
  return "obsidian";
}

export function applyTheme(id: ThemeId): void {
  const el = document.documentElement;
  el.setAttribute("data-theme", id);
  if (id === "dawn") el.classList.remove("dark");
  else el.classList.add("dark");
  try {
    localStorage.setItem(KEY, id);
    if (isDarkTheme(id)) localStorage.setItem(DARK_KEY, id);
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

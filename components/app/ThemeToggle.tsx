"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

// The theme lives on <html class="dark">, applied before paint by the no-FOUC
// script in the root layout. We read it as an external store rather than mirror
// it into component state, so the button always reflects the real DOM.
function subscribe(onChange: () => void) {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}
function isDarkNow() {
  return document.documentElement.classList.contains("dark");
}

// Dark/light toggle. Writes `.dark` on <html> and persists to localStorage.
export function ThemeToggle() {
  // Server + hydration default to dark (html ships with `dark`); the store
  // corrects to the real value on the client right after mount.
  const dark = useSyncExternalStore(subscribe, isDarkNow, () => true);

  function toggle() {
    const isDark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("xp-theme", isDark ? "dark" : "light");
    } catch {
      /* storage unavailable — toggle still applies for the session */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title="Toggle theme"
      className="text-nav-foreground/70 hover:text-nav-foreground flex h-7 w-7 items-center justify-center rounded-full border border-white/15 transition-colors hover:border-white/30"
    >
      {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
    </button>
  );
}

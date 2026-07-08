"use client";

import { useSyncExternalStore } from "react";
import { subscribeTheme, currentTheme, type ThemeId } from "./theme";

// Client hook: the active theme id, reactive to data-theme changes. Server
// snapshot is "classic" so structural theme swaps only differ after hydration.
export function useThemeId(): ThemeId {
  return useSyncExternalStore(subscribeTheme, currentTheme, () => "classic");
}

"use client";

import { NavMenu, type NavGroup } from "./NavMenu";
import { useThemeId } from "./useTheme";

// Renders the classic grouped desktop nav for every theme except "tns", where
// the floating capsule (TnsNav) takes over instead.
export function PrimaryNav({ groups }: { groups: NavGroup[] }) {
  const theme = useThemeId();
  if (theme === "tns") return null;
  return <NavMenu groups={groups} />;
}

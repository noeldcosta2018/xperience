"use client";

import { useEffect } from "react";

// Reveals elements marked with `.xp-reveal` as they scroll into view. The base
// state is fully visible (no-JS and reduced-motion users see everything), so we
// never gate content on a class that might not fire. On mount we observe every
// element with one IntersectionObserver:
//   - already in view  -> reveal immediately (never hidden, so no flash)
//   - below the fold    -> hidden while off-screen, then faded + slid up when it
//                          scrolls in (the user never sees the hide happen)
// This is driven by real intersection state, not a mount-time rect measurement,
// so it is immune to layout that settles after first paint (e.g. charts sizing).
export function ScrollReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".xp-reveal"));
    if (!els.length) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") {
      els.forEach((el) => el.classList.add("xp-in"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) {
            el.classList.remove("xp-reveal-prep");
            el.classList.add("xp-in");
            io.unobserve(el);
          } else if (!el.classList.contains("xp-in")) {
            // First sighting and it's off-screen: hide it so it can animate in
            // when the user scrolls down to it. Off-screen, so no visible flash.
            el.classList.add("xp-reveal-prep");
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    for (const el of els) io.observe(el);
    return () => io.disconnect();
  }, []);

  return null;
}

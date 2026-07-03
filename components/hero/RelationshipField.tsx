"use client";

import { useEffect, useRef } from "react";
import { FieldGraph } from "./FieldGraph";

// Signature "Relationship Intelligence Field": a dim base layer masked by a soft
// radial hole that follows the pointer, revealing an illuminated graph beneath.
// A restrained signal ring pulses at the cursor on hover.
//
// - Surface adapts per theme via --hero-* tokens and --ink (Classic/Signal-Dark/
//   Cobalt stay dark; Signal Light hides the dark field for a pale watermark —
//   see .xp-hero rules in globals.css).
// - Layers are pointer-events:none; the content above (children) stays fully
//   interactive, keyboard-accessible and unaffected by tracking.
// - Touch / no-hover devices get a static layered reveal (no tracking).
// - prefers-reduced-motion disables the ring (handled in CSS).
export function RelationshipField({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Only track on devices with a precise, hovering pointer.
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--mx", `${x}px`);
        el.style.setProperty("--my", `${y}px`);
        el.setAttribute("data-active", "true");
      });
    };
    const onLeave = () => el.setAttribute("data-active", "false");

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-active="false"
      className="xp-field xp-hero bg-ink relative overflow-hidden"
    >
      {/* Dark relationship field — hidden under Signal Light for a pale
          watermark (see .xp-hero rules). */}
      <div className="xp-hero-field pointer-events-none absolute inset-0">
        {/* Reveal layer (beneath) */}
        <div className="xp-hero-reveal absolute inset-0">
          <FieldGraph variant="reveal" />
        </div>

        {/* Base layer (on top), masked by the cursor hole */}
        <div className="xp-field-base xp-grid absolute inset-0 bg-ink">
          <FieldGraph variant="base" />
        </div>

        {/* Scrims: guarantee text contrast over the field */}
        <div className="xp-hero-scrim from-ink via-ink/85 absolute inset-0 bg-gradient-to-r to-transparent" />
        <div className="xp-hero-scrim from-ink/90 absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t to-transparent" />

        {/* Expanding signal ring at the cursor (hover only, motion-safe) */}
        <span className="xp-signal-ring" aria-hidden />
      </div>

      {/* Content sits above everything and stays fully interactive */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

// Looping typewriter for the hero highlight. Types the phrase in, holds, deletes
// and repeats. The full phrase is always reserved in the layout (an invisible
// in-flow copy sizes the box) so the highlight never changes width and the page
// never shifts up or down as it animates.
//
// State starts at the full length so SSR, no-JS and reduced-motion all render
// the complete phrase; the loop only runs when motion is allowed.
export function TypingText({ text }: { text: string }) {
  const [count, setCount] = useState(text.length);

  useEffect(() => {
    // Honor an OS reduced-motion preference by holding the full phrase (the
    // initial state already shows it), skipping the loop entirely.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let n = text.length;
    let dir = -1; // start by deleting the pre-rendered full phrase, then retype
    let timer = 0;

    const loop = () => {
      n += dir;
      setCount(n);
      let delay = dir === 1 ? 85 : 40;
      if (n >= text.length) {
        dir = -1;
        delay = 1800; // hold on the full phrase
      } else if (n <= 0) {
        dir = 1;
        delay = 550; // brief pause before typing again
      }
      timer = window.setTimeout(loop, delay);
    };

    timer = window.setTimeout(loop, 1400); // let the full phrase read first
    return () => window.clearTimeout(timer);
  }, [text]);

  return (
    <span className="relative inline-block align-baseline" aria-label={text}>
      {/* Invisible in-flow copy reserves the full width + height. */}
      <span aria-hidden className="invisible whitespace-nowrap">
        {text}
      </span>
      {/* Animated overlay, positioned over the reserved space. */}
      <span aria-hidden className="absolute inset-0 whitespace-nowrap">
        {text.slice(0, count)}
        <span className="xp-caret" />
      </span>
    </span>
  );
}

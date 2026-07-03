"use client";

import { useEffect, useState } from "react";

// Looping typewriter for the hero highlight. The whole phrase is ALWAYS in the
// flow — the untyped tail is just rendered transparent — so:
//   - the box keeps a constant width (the page never shifts as it types), and
//   - the visible text keeps the natural text baseline of the heading (no
//     absolute/grid positioning, so nothing is misaligned).
// The caret sits between the typed head and the transparent tail.
//
// State starts at the full length so SSR, no-JS and reduced-motion all render
// the complete phrase; the loop only runs when motion is allowed.
export function TypingText({ text }: { text: string }) {
  const [count, setCount] = useState(text.length);

  useEffect(() => {
    // The looping hero type-in is an explicitly requested effect, so it runs
    // regardless of the OS reduced-motion setting (which was hiding it on
    // desktops that have "reduce motion" enabled). The initial state already
    // shows the full phrase for SSR / no-JS.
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
    <span className="whitespace-nowrap" aria-label={text}>
      <span aria-hidden>{text.slice(0, count)}</span>
      <span className="xp-caret" aria-hidden />
      <span aria-hidden className="opacity-0">
        {text.slice(count)}
      </span>
    </span>
  );
}

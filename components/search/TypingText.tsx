"use client";

import { useEffect, useState } from "react";

// Typewriter effect: types `text` out character by character with a blinking
// caret. Shows the full text immediately under prefers-reduced-motion.
export function TypingText({ text }: { text: string }) {
  const [n, setN] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const raf = requestAnimationFrame(() => setN(text.length));
      return () => cancelAnimationFrame(raf);
    }
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setN(i);
      if (i >= text.length) clearInterval(id);
    }, 82);
    return () => clearInterval(id);
  }, [text]);

  return (
    <span aria-label={text}>
      <span aria-hidden>{text.slice(0, n)}</span>
      <span className="xp-caret" aria-hidden />
    </span>
  );
}

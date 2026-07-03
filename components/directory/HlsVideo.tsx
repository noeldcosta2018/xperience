"use client";

import { useEffect, useRef } from "react";

// Plays an HLS (.m3u8) stream. Uses the browser's native HLS where available
// (Safari), otherwise lazily loads hls.js so it stays out of the main bundle.
export function HlsVideo({
  src,
  poster,
  className,
}: {
  src: string;
  poster?: string;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    // Autoplay is only allowed while muted; React's `muted` prop isn't reliably
    // reflected onto the element, so pin it here before attempting to play.
    video.muted = true;
    const tryPlay = () => video.play().catch(() => {});

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
      tryPlay();
      return;
    }

    let cancelled = false;
    let hls: { destroy: () => void } | null = null;
    import("hls.js").then(({ default: Hls }) => {
      if (cancelled || !video) return;
      if (Hls.isSupported()) {
        // Bias hard toward the highest-quality rendition for a crystal-clear
        // picture: don't cap to the element size and start on the top level.
        const instance = new Hls({
          enableWorker: true,
          capLevelToPlayerSize: false,
          startLevel: -1,
          maxBufferLength: 30,
          abrEwmaDefaultEstimate: 8_000_000,
        });
        instance.on(Hls.Events.MANIFEST_PARSED, () => {
          const top = instance.levels.length - 1;
          instance.startLevel = top;
          instance.nextLevel = top;
          tryPlay();
        });
        instance.loadSource(src);
        instance.attachMedia(video);
        hls = instance;
      } else {
        video.src = src;
        tryPlay();
      }
    });

    return () => {
      cancelled = true;
      if (hls) hls.destroy();
    };
  }, [src]);

  return (
    <video
      ref={ref}
      controls
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      poster={poster}
      className={className}
    />
  );
}

"use client";

import { useState } from "react";
import { personPortrait, initials } from "@/lib/avatar";

// Person avatar: a gender-matched portrait with a monogram fallback (used when
// there's no portrait, or if the image fails to load).
export function Portrait({
  name,
  gender,
  id,
  photoUrl,
  className = "h-10 w-10",
}: {
  name: string;
  gender: string | null;
  id: string;
  photoUrl?: string | null;
  className?: string;
}) {
  const url = photoUrl || personPortrait(gender, id);
  const [failed, setFailed] = useState(false);
  const show = url && !failed;

  return (
    <span
      className={`bg-coral/15 text-coral-ink relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${className}`}
    >
      {show ? (
        // eslint-disable-next-line @next/next/no-img-element -- external demo avatar; next/image would require remote host config
        <img
          src={url}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-xs font-semibold">{initials(name)}</span>
      )}
    </span>
  );
}

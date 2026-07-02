"use client";

import { useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { createVoiceEngine, type VoiceEngine } from "@/lib/voice/engine";

// Reusable mic button. Dictates into the field with id=targetId by appending the
// transcript. Uses the Web Speech API in dev (decision #7); degrades quietly
// where unsupported (e.g. headless browsers).
export function VoiceInput({
  targetId,
  lang = "en-US",
}: {
  targetId: string;
  lang?: string;
}) {
  const [listening, setListening] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const engineRef = useRef<VoiceEngine | null>(null);

  function toggle() {
    if (!engineRef.current) engineRef.current = createVoiceEngine(lang);
    const engine = engineRef.current;
    if (!engine.isSupported) {
      setUnsupported(true);
      return;
    }
    if (listening) {
      engine.stop();
      setListening(false);
      return;
    }
    setListening(true);
    engine.start(
      (text) => {
        const el = document.getElementById(targetId) as
          | HTMLInputElement
          | HTMLTextAreaElement
          | null;
        if (el) {
          el.value = el.value ? `${el.value} ${text}` : text;
          el.dispatchEvent(new Event("input", { bubbles: true }));
        }
      },
      () => setListening(false),
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      data-testid="voice-input"
      aria-pressed={listening}
      title={
        unsupported
          ? "Voice input isn't supported in this browser"
          : listening
            ? "Stop dictation"
            : "Dictate"
      }
      className="text-muted-foreground hover:text-primary inline-flex h-8 w-8 items-center justify-center rounded-md border"
    >
      {unsupported ? (
        <MicOff className="h-4 w-4" />
      ) : (
        <Mic className={`h-4 w-4 ${listening ? "text-primary animate-pulse" : ""}`} />
      )}
    </button>
  );
}

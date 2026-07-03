"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { createSpeechEngine, type SpeechEngine } from "@/lib/voice/engine";
import { useI18n, useT } from "@/components/i18n/I18nProvider";

// Reads the given text aloud (text-to-speech), in the active UI language.
// Toggles to a stop control while speaking. Renders nothing meaningful on
// browsers without speech synthesis (they just get an inert control, which is
// effectively never — support is universal in modern browsers).
export function SpeakButton({ text, className = "" }: { text: string; className?: string }) {
  const { locale } = useI18n();
  const t = useT();
  const [speaking, setSpeaking] = useState(false);
  const engineRef = useRef<SpeechEngine | null>(null);

  useEffect(() => {
    engineRef.current = createSpeechEngine();
    return () => engineRef.current?.cancel();
  }, []);

  const lang = locale === "ar" ? "ar-QA" : "en-US";

  function toggle() {
    const engine = engineRef.current;
    if (!engine || !engine.isSupported || !text.trim()) return;
    if (speaking) {
      engine.cancel();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    engine.speak(text, { lang, onEnd: () => setSpeaking(false) });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={speaking ? t("voice.stop") : t("voice.listen")}
      className={`text-muted-foreground hover:text-coral-ink inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-medium transition-colors ${className}`}
    >
      {speaking ? (
        <Square className="h-3.5 w-3.5" aria-hidden />
      ) : (
        <Volume2 className="h-3.5 w-3.5" aria-hidden />
      )}
      {speaking ? t("voice.stop") : t("voice.listen")}
    </button>
  );
}

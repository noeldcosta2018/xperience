// Reusable speech-to-text behind a thin engine interface so the backend swaps
// cleanly (decision #7): browser Web Speech API in dev, Azure AI Speech in prod.
// Languages: English + Arabic (ar-QA) — confirm the production locale later.

export type VoiceEngine = {
  isSupported: boolean;
  start: (onResult: (text: string) => void, onEnd?: () => void) => void;
  stop: () => void;
};

type SpeechAlternative = { transcript: string };
type BrowserSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult:
    | ((event: { results: ArrayLike<ArrayLike<SpeechAlternative>> }) => void)
    | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const unsupportedEngine: VoiceEngine = {
  isSupported: false,
  start: () => {},
  stop: () => {},
};

// Text-to-speech (decision #7 completes STT/TTS). Browser Web Speech API in dev,
// swappable for Azure AI Speech in prod. Languages: English + Arabic (ar-QA).
export type SpeechEngine = {
  isSupported: boolean;
  speak: (text: string, opts?: { lang?: string; onEnd?: () => void }) => void;
  cancel: () => void;
};

export function createSpeechEngine(): SpeechEngine {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { isSupported: false, speak: () => {}, cancel: () => {} };
  }
  const synth = window.speechSynthesis;
  return {
    isSupported: true,
    speak(text, opts) {
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const lang = opts?.lang ?? "en-US";
      utter.lang = lang;
      const voice = synth.getVoices().find((v) => v.lang.startsWith(lang.slice(0, 2)));
      if (voice) utter.voice = voice;
      utter.rate = 1;
      utter.onend = () => opts?.onEnd?.();
      utter.onerror = () => opts?.onEnd?.();
      synth.speak(utter);
    },
    cancel() {
      synth.cancel();
    },
  };
}

export function createVoiceEngine(lang = "en-US"): VoiceEngine {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return unsupportedEngine;

  const recognition = new Ctor();
  recognition.lang = lang;
  recognition.interimResults = false;
  recognition.continuous = false;

  return {
    isSupported: true,
    start(onResult, onEnd) {
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) onResult(transcript);
      };
      recognition.onend = () => onEnd?.();
      recognition.start();
    },
    stop() {
      recognition.stop();
    },
  };
}

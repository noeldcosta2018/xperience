import { describe, it, expect } from "vitest";
import { createVoiceEngine } from "@/lib/voice/engine";

describe("voice engine", () => {
  it("returns an unsupported no-op engine when no SpeechRecognition (e.g. server/node)", () => {
    const engine = createVoiceEngine("en-US");
    expect(engine.isSupported).toBe(false);
    // no-op methods must not throw
    expect(() => engine.start(() => {})).not.toThrow();
    expect(() => engine.stop()).not.toThrow();
  });
});

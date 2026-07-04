"use client";

import { useRef, useState } from "react";
import { Sparkles, Send } from "lucide-react";
import { useT } from "@/components/i18n/I18nProvider";

type Msg = { role: "user" | "assistant"; content: string };

export function Chat() {
  const t = useT();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const suggestions = [t("asst.suggest1"), t("asst.suggest2"), t("asst.suggest3")];

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;
    const next = [...messages, { role: "user" as const, content: clean }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const data = (await res.json()) as { reply?: string };
      setMessages((m) => [...m, { role: "assistant", content: data.reply || "…" }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: t("asst.error") }]);
    } finally {
      setLoading(false);
      requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }));
    }
  }

  return (
    <div className="border-border bg-card flex h-[65vh] min-h-[420px] flex-col overflow-hidden rounded-2xl border">
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-5">
        {messages.length === 0 && (
          <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-4 text-center">
            <Sparkles className="text-coral h-7 w-7" aria-hidden />
            <p className="max-w-sm text-sm">{t("asst.greeting")}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="border-border hover:border-coral/40 rounded-full border px-3 py-1.5 text-xs transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-coral text-white"
                  : "bg-muted text-foreground/90"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-muted text-muted-foreground flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm italic">
              <Sparkles className="h-4 w-4 animate-pulse" aria-hidden />
              {t("asst.thinking")}
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="border-border flex items-center gap-2 border-t p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("asst.placeholder")}
          aria-label={t("asst.placeholder")}
          className="text-foreground flex-1 bg-transparent px-2 text-sm outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label={t("asst.send")}
          className="bg-coral inline-flex h-9 w-9 items-center justify-center rounded-full text-white transition-opacity disabled:opacity-40"
        >
          <Send className="h-4 w-4" aria-hidden />
        </button>
      </form>
    </div>
  );
}

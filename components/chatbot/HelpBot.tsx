"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { X, Send } from "lucide-react";
import { useT } from "@/components/i18n/I18nProvider";

type Msg = { role: "user" | "assistant"; content: string };

// Original, brand-neutral assistant avatar. Swap the inner SVG for the QF
// chatbot avatar asset when available (drop it in /public and use next/image).
function BotAvatar({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden role="img">
      <defs>
        <radialGradient id="botg" cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#ff9d76" />
          <stop offset="0.55" stopColor="#e0567f" />
          <stop offset="1" stopColor="#a81d47" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#botg)" />
      <circle cx="24" cy="29" r="3.4" fill="#fff" />
      <circle cx="40" cy="29" r="3.4" fill="#fff" />
      <path d="M23 39c3 4 15 4 18 0" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="9.5" r="2.4" fill="#fff" opacity="0.9" />
      <path d="M32 12v4" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
    </svg>
  );
}

function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
    const m = /^\*\*([^*]+)\*\*$/.exec(part);
    return m ? <strong key={i}>{m[1]}</strong> : <span key={i}>{part}</span>;
  });
}
function renderMarkdown(text: string): ReactNode {
  const lines = text.split("\n");
  const out: ReactNode[] = [];
  let bullets: string[] | null = null;
  const flush = () => {
    if (!bullets) return;
    out.push(
      <ul key={out.length} className="flex flex-col gap-1">
        {bullets.map((b, i) => (
          <li key={i} className="flex gap-2">
            <span className="bg-coral/60 mt-2 h-1 w-1 shrink-0 rounded-full" aria-hidden />
            <span>{renderInline(b)}</span>
          </li>
        ))}
      </ul>,
    );
    bullets = null;
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const li = /^\s*(?:[-*•]|\d+[.)])\s+(.*)/.exec(line);
    if (li) (bullets ??= []).push(li[1]);
    else {
      flush();
      if (line.trim()) out.push(<p key={out.length}>{renderInline(line)}</p>);
    }
  }
  flush();
  return <div className="flex flex-col gap-2">{out}</div>;
}

export function HelpBot() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }));
  }, [open, messages, loading]);

  const suggestions = [t("help.s1"), t("help.s2"), t("help.s3")];

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;
    const next = [...messages, { role: "user" as const, content: clean }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/help", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const data = (await res.json()) as { reply?: string };
      setMessages((m) => [...m, { role: "assistant", content: data.reply || "…" }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: t("help.error") }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-[120] flex items-end justify-end p-4 sm:p-5">
      {/* Panel */}
      {open && (
        <div
          role="dialog"
          aria-label={t("help.title")}
          className="pointer-events-auto animate-in fade-in slide-in-from-bottom-3 mb-[68px] flex h-[70vh] max-h-[560px] w-full max-w-[380px] flex-col overflow-hidden rounded-2xl border border-[color:color-mix(in_oklab,var(--nav-foreground)_14%,transparent)] shadow-2xl duration-200"
        >
          {/* Header */}
          <div className="bg-nav text-nav-foreground flex items-center gap-3 px-4 py-3">
            <BotAvatar size={38} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{t("help.title")}</p>
              <p className="text-nav-foreground/60 text-xs">{t("help.subtitle")}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("help.close")}
              className="text-nav-foreground/70 hover:text-nav-foreground hover:bg-white/10 -me-1 inline-flex h-8 w-8 items-center justify-center rounded-lg"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="bg-card flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && (
              <div className="flex flex-col gap-3">
                <div className="bg-muted text-foreground/90 max-w-[90%] rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-sm leading-relaxed">
                  {t("help.greeting")}
                </div>
                <div className="flex flex-col items-start gap-1.5">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="border-border hover:border-coral/50 hover:text-coral-ink rounded-full border px-3 py-1.5 text-xs transition-colors"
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
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-coral rounded-tr-sm text-white"
                      : "bg-muted text-foreground/90 rounded-tl-sm"
                  }`}
                >
                  {m.role === "user" ? m.content : renderMarkdown(m.content)}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-muted text-muted-foreground flex items-center gap-1.5 rounded-2xl rounded-tl-sm px-3.5 py-3">
                  <span className="bg-coral/70 h-1.5 w-1.5 animate-bounce rounded-full [animation-delay:-0.2s]" />
                  <span className="bg-coral/70 h-1.5 w-1.5 animate-bounce rounded-full [animation-delay:-0.1s]" />
                  <span className="bg-coral/70 h-1.5 w-1.5 animate-bounce rounded-full" />
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="bg-card border-border flex items-center gap-2 border-t p-2.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("help.placeholder")}
              aria-label={t("help.placeholder")}
              className="text-foreground flex-1 bg-transparent px-2 text-sm outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={t("help.send")}
              className="bg-coral inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition-opacity disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Launcher */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? t("help.close") : t("help.open")}
        aria-expanded={open}
        className="pointer-events-auto absolute bottom-4 end-4 inline-flex h-14 w-14 items-center justify-center rounded-full shadow-xl ring-1 ring-black/10 transition-transform hover:scale-105 sm:bottom-5 sm:end-5"
      >
        {open ? (
          <span className="bg-nav text-nav-foreground flex h-14 w-14 items-center justify-center rounded-full">
            <X className="h-6 w-6" />
          </span>
        ) : (
          <BotAvatar size={56} />
        )}
      </button>
    </div>
  );
}

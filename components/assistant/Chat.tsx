"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Sparkles, Send, BadgeCheck } from "lucide-react";
import { useT } from "@/components/i18n/I18nProvider";

type Person = {
  id: string;
  name: string;
  expertise: string[];
  region: string | null;
  openToEngage: boolean;
  validated: boolean;
};
type Msg = { role: "user" | "assistant"; content: string; people?: Person[] };

// Inline: render **bold** spans; everything else is plain text.
function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
    const m = /^\*\*([^*]+)\*\*$/.exec(part);
    return m ? <strong key={i}>{m[1]}</strong> : <span key={i}>{part}</span>;
  });
}

// Lightweight markdown: paragraphs, bullet and numbered lists, bold. Keeps the
// assistant's answer clean instead of leaking raw ** and * markers.
function renderMarkdown(text: string): ReactNode {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const items = list.items.map((it, i) => <li key={i}>{renderInline(it)}</li>);
    blocks.push(
      list.ordered ? (
        <ol key={blocks.length} className="ms-4 flex list-decimal flex-col gap-1">
          {items}
        </ol>
      ) : (
        <ul key={blocks.length} className="ms-1 flex flex-col gap-1.5">
          {list.items.map((it, i) => (
            <li key={i} className="flex gap-2">
              <span className="bg-coral/60 mt-2 h-1 w-1 shrink-0 rounded-full" aria-hidden />
              <span>{renderInline(it)}</span>
            </li>
          ))}
        </ul>
      ),
    );
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const ol = /^\s*\d+[.)]\s+(.*)/.exec(line);
    const ul = /^\s*[-*•]\s+(.*)/.exec(line);
    if (ol) {
      if (!list || !list.ordered) {
        flush();
        list = { ordered: true, items: [] };
      }
      list.items.push(ol[1]);
    } else if (ul) {
      if (!list || list.ordered) {
        flush();
        list = { ordered: false, items: [] };
      }
      list.items.push(ul[1]);
    } else {
      flush();
      if (line.trim()) blocks.push(<p key={blocks.length}>{renderInline(line)}</p>);
    }
  }
  flush();
  return <div className="flex flex-col gap-2">{blocks}</div>;
}

function PersonCards({ people }: { people: Person[] }) {
  const t = useT();
  return (
    <div className="mt-2 grid gap-2 sm:grid-cols-2">
      {people.map((p) => (
        <Link
          key={p.id}
          href={`/people/${p.id}`}
          className="border-border bg-card hover:border-coral/50 group flex flex-col gap-1.5 rounded-xl border p-3 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="group-hover:text-coral-ink text-sm font-medium transition-colors">{p.name}</span>
            {p.validated && (
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-label={t("validation.status.VERIFIED")} />
            )}
          </div>
          {p.region && <span className="text-muted-foreground text-xs">{p.region}</span>}
          {p.expertise.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {p.expertise.slice(0, 3).map((e) => (
                <span key={e} className="border-border text-muted-foreground rounded-full border px-2 py-0.5 text-[11px]">
                  {e}
                </span>
              ))}
            </div>
          )}
          {p.openToEngage && (
            <span className="mt-auto pt-0.5 text-[11px] font-medium text-emerald-600">{t("intel.openToEngage")}</span>
          )}
        </Link>
      ))}
    </div>
  );
}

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
        body: JSON.stringify({ messages: next.map(({ role, content }) => ({ role, content })) }),
      });
      const data = (await res.json()) as { reply?: string; people?: Person[] };
      setMessages((m) => [...m, { role: "assistant", content: data.reply || "…", people: data.people }]);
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
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="flex justify-end">
              <div className="bg-coral max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed text-white">
                {m.content}
              </div>
            </div>
          ) : (
            <div key={i} className="flex flex-col items-start gap-2">
              <div className="bg-muted text-foreground/90 max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed">
                {renderMarkdown(m.content)}
              </div>
              {m.people && m.people.length > 0 && (
                <div className="w-full max-w-[88%]">
                  <PersonCards people={m.people} />
                </div>
              )}
            </div>
          ),
        )}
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

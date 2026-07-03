"use client";

import { useEffect, useRef, useState } from "react";
import {
  Search,
  ArrowRight,
  Sparkles,
  X,
  BookOpen,
  Handshake,
  Building2,
  Loader2,
  Database,
  Check,
} from "lucide-react";
import { Portrait } from "@/components/directory/Portrait";
import { ContactActions } from "@/components/directory/ContactActions";
import { XperienceButton } from "@/components/ui/xperience-button";
import { SpeakButton } from "@/components/voice/SpeakButton";
import { useT } from "@/components/i18n/I18nProvider";

type MatchPerson = {
  id: string;
  fullName: string;
  honorific: string | null;
  headline: string;
  org: string | null;
  region: string | null;
  photoUrl: string | null;
  gender: string | null;
  skills: string[];
  publicationCount: number;
  engagementCount: number;
  openToEngage: boolean;
  inferredSkills: { name: string; confidence: number }[];
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
};

type Match = {
  person: MatchPerson;
  matchPercent: number;
  rationale: string;
  highlightSkills: string[];
};

export function TalentSearch({ suggestions }: { suggestions: string[] }) {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const t = useT();

  async function run(raw: string) {
    const q = raw.trim();
    if (!q || loading) return;
    setQuery(q);
    setSubmitted(q);
    setLoading(true);
    setError(null);
    setSelectedId(null);
    setMatches(null);
    try {
      const res = await fetch("/api/intelligence/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { matches: Match[] };
      setMatches(data.matches);
      if (data.matches.length) setSelectedId(data.matches[0].person.id);
    } catch {
      setError(t("intel.error"));
    } finally {
      setLoading(false);
    }
  }

  const selected = matches?.find((m) => m.person.id === selectedId) ?? null;

  // On small screens, bring the briefing into view when a card is picked.
  useEffect(() => {
    if (!selected) return;
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [selectedId, selected]);

  return (
    <div className="flex flex-col gap-6">
      <SearchBar value={query} onChange={setQuery} onSubmit={() => run(query)} loading={loading} />

      <div className="flex flex-wrap gap-2.5">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => run(s)}
            className="border-border text-muted-foreground hover:text-foreground hover:border-coral/50 rounded-full border bg-card/40 px-4 py-2 text-left text-sm transition-colors"
          >
            {s}
          </button>
        ))}
      </div>

      {loading && <LoadingState query={submitted} />}
      {error && (
        <p className="border-border text-muted-foreground rounded-xl border border-dashed py-10 text-center text-sm">
          {error}
        </p>
      )}

      {matches && !loading && (
        <>
          <p className="text-muted-foreground text-sm">
            <span className="text-foreground font-semibold">{matches.length}</span>{" "}
            {matches.length === 1 ? t("intel.matchSingular") : t("intel.matchPlural")}{" "}
            {t("intel.matchesFor")}{" "}
            <span className="text-foreground font-medium">“{submitted}”</span>
          </p>

          {matches.length === 0 ? (
            <p className="border-border text-muted-foreground rounded-xl border border-dashed py-14 text-center text-sm">
              {t("intel.noMatches")}
            </p>
          ) : (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
              <ul className="flex flex-col gap-4">
                {matches.map((m) => (
                  <li key={m.person.id}>
                    <MatchCard
                      match={m}
                      active={m.person.id === selectedId}
                      onSelect={() => setSelectedId(m.person.id)}
                    />
                  </li>
                ))}
              </ul>

              {selected && (
                <div ref={panelRef} className="lg:sticky lg:top-24">
                  <BriefingPanel
                    key={selected.person.id}
                    match={selected}
                    query={submitted}
                    onClose={() => setSelectedId(null)}
                  />
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SearchBar({
  value,
  onChange,
  onSubmit,
  loading,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  loading: boolean;
}) {
  const t = useT();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="flex flex-col gap-3 sm:flex-row sm:items-center"
    >
      <div className="xp-searchbar bg-card relative flex-1 rounded-full border">
        <Search
          className="text-muted-foreground pointer-events-none absolute top-1/2 start-5 h-5 w-5 -translate-y-1/2"
          aria-hidden
        />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t("intel.placeholder")}
          aria-label={t("intel.searchAria")}
          className="text-foreground placeholder:text-muted-foreground h-14 w-full rounded-full bg-transparent pe-5 ps-14 text-base outline-none"
        />
      </div>
      <XperienceButton
        type="submit"
        variant="primary"
        pill
        disabled={loading}
        trailingIcon={<ArrowRight className="xp-flip-rtl h-4 w-4" />}
        className="h-14 px-7 text-[15px]"
      >
        {loading ? t("intel.searching") : t("intel.search")}
      </XperienceButton>
    </form>
  );
}

function LoadingState({ query }: { query: string }) {
  const t = useT();
  return (
    <div className="border-border bg-card/40 flex items-center gap-3 rounded-xl border px-5 py-6">
      <span className="relative inline-flex h-5 w-5 items-center justify-center" aria-hidden>
        <Loader2 className="text-coral-ink h-5 w-5 animate-spin" />
        <Sparkles className="text-coral-ink absolute h-2.5 w-2.5" />
      </span>
      <p className="text-muted-foreground text-sm">
        {t("intel.reasoningOver")}{" "}
        <span className="text-foreground font-medium">“{query}”</span>
        <ThinkingDots />
      </p>
    </div>
  );
}

// Animated "thinking" dots.
function ThinkingDots() {
  return (
    <span className="ml-0.5 inline-flex" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="xp-think-dot text-coral-ink"
          style={{ animationDelay: `${i * 160}ms` }}
        >
          .
        </span>
      ))}
    </span>
  );
}

function MatchCard({
  match,
  active,
  onSelect,
}: {
  match: Match;
  active: boolean;
  onSelect: () => void;
}) {
  const t = useT();
  const { person, matchPercent, rationale, highlightSkills } = match;
  const highlight = new Set(highlightSkills.map((s) => s.toLowerCase()));
  // Show highlighted skills first, capped so cards stay tidy.
  const skills = [...person.skills].sort(
    (a, b) => Number(highlight.has(b.toLowerCase())) - Number(highlight.has(a.toLowerCase())),
  );
  const shown = skills.slice(0, 4);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={`xp-result-card bg-card w-full rounded-2xl border p-5 text-start transition-colors ${
        active ? "border-coral/70" : "border-border hover:border-coral/40"
      }`}
    >
      <div className="flex items-start gap-4">
        <Portrait
          name={person.fullName}
          gender={person.gender}
          id={person.id}
          photoUrl={person.photoUrl}
          className="h-12 w-12"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-foreground truncate text-base font-semibold">
                {person.honorific ? `${person.honorific} ` : ""}
                {person.fullName}
              </p>
              <p className="text-muted-foreground truncate text-sm">{person.headline}</p>
            </div>
            <p className="text-turquoise-ink shrink-0 text-lg font-bold leading-none">
              {matchPercent}
              <span className="text-xs font-medium">{t("intel.percentMatch")}</span>
            </p>
          </div>

          <p className="text-foreground/80 mt-3 border-s-2 border-coral/60 ps-3 text-sm leading-relaxed">
            {rationale}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {shown.map((s) => {
              const on = highlight.has(s.toLowerCase());
              return (
                <span
                  key={s}
                  className={`rounded-full px-2.5 py-0.5 text-xs ${
                    on
                      ? "bg-coral/12 text-coral-ink font-medium"
                      : "border-border text-muted-foreground border"
                  }`}
                >
                  {s}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </button>
  );
}

function BriefingPanel({
  match,
  query,
  onClose,
}: {
  match: Match;
  query: string;
  onClose: () => void;
}) {
  const { person } = match;
  const t = useT();
  const [briefing, setBriefing] = useState("");
  const [drafting, setDrafting] = useState(true);

  // The panel is keyed by person.id, so a new selection remounts it and the
  // initial state ("", drafting) already applies — no in-effect reset needed.
  useEffect(() => {
    let cancelled = false;
    const ctrl = new AbortController();
    (async () => {
      try {
        const res = await fetch("/api/intelligence/briefing", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ personId: person.id, query }),
          signal: ctrl.signal,
        });
        if (!res.body) throw new Error("no body");
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!cancelled) {
            setDrafting(false);
            setBriefing((prev) => prev + dec.decode(value, { stream: true }));
          }
        }
      } catch {
        /* aborted or failed */
      } finally {
        if (!cancelled) setDrafting(false);
      }
    })();
    return () => {
      cancelled = true;
      ctrl.abort();
    };
  }, [person.id, query]);

  return (
    <div className="border-border bg-card overflow-hidden rounded-2xl border shadow-lg">
      {/* Header — burgundy panel (theme-independent, executive look) */}
      <div className="relative bg-gradient-to-br from-[#6f1231] to-[#48091f] p-5 text-white">
        <button
          type="button"
          onClick={onClose}
          aria-label={t("intel.closeBriefing")}
          className="absolute top-4 end-4 text-white/60 transition-colors hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-3.5">
          <Portrait
            name={person.fullName}
            gender={person.gender}
            id={person.id}
            photoUrl={person.photoUrl}
            className="h-14 w-14 ring-2 ring-white/15"
          />
          <div className="min-w-0 pe-6">
            <p className="xp-serif truncate text-xl font-semibold">
              {person.honorific ? `${person.honorific} ` : ""}
              {person.fullName}
            </p>
            <p className="truncate text-sm text-white/70">{person.headline}</p>
          </div>
        </div>

        <div className="mt-5 flex items-end gap-4">
          <Stat
            label={t("intel.entity")}
            value={person.org ?? "-"}
            icon={<Building2 className="h-3.5 w-3.5 shrink-0" />}
            className="min-w-0 flex-1"
          />
          <Stat
            label={t("intel.publications")}
            value={String(person.publicationCount)}
            className="shrink-0"
          />
          <Stat
            label={t("intel.engagements")}
            value={String(person.engagementCount)}
            className="shrink-0"
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {person.openToEngage && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-turquoise px-3 py-1 text-xs font-semibold text-[#0c1f1a]">
              <Handshake className="h-3.5 w-3.5" aria-hidden /> {t("intel.openToEngage")}
            </span>
          )}
          <AddToDatabaseButton personId={person.id} />
        </div>
      </div>

      <div className="p-5">
        {/* Reach out */}
        {(person.email || person.phone || person.linkedinUrl) && (
          <div className="border-border mb-5 border-b pb-5">
            <h3 className="text-muted-foreground mb-2.5 text-[11px] font-semibold tracking-wider uppercase">
              {t("intel.reachOut")}
            </h3>
            <ContactActions
              email={person.email}
              phone={person.phone}
              linkedinUrl={person.linkedinUrl}
            />
          </div>
        )}

        {/* Executive briefing */}
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h3 className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
            {t("intel.executiveBriefing")}
          </h3>
          {briefing && !drafting && (
            <SpeakButton
              text={briefing
                .split("\n")
                .map((l) => l.replace(/^\s*[-•*]\s*/, "").trim())
                .filter(Boolean)
                .join(". ")}
            />
          )}
        </div>
        <div>
          {drafting && !briefing ? (
            <p className="text-muted-foreground flex items-center text-sm italic">
              {t("intel.drafting")}
              <ThinkingDots />
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {briefing
                .split("\n")
                .map((l) => l.replace(/^\s*[-•*]\s*/, "").trim())
                .filter(Boolean)
                .map((b, i, arr) => (
                  <li key={i} className="text-foreground/90 flex gap-2.5 text-sm leading-relaxed">
                    <span className="bg-coral mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" aria-hidden />
                    <span>
                      {b}
                      {drafting && i === arr.length - 1 && <span className="xp-caret" aria-hidden />}
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </div>

        {/* Inferred skills */}
        {person.inferredSkills.length > 0 && (
          <div className="mt-6">
            <h3 className="text-muted-foreground mb-1 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase">
              <BookOpen className="h-3.5 w-3.5" aria-hidden /> {t("intel.inferredSkills")}
            </h3>
            <p className="text-muted-foreground mb-3 text-xs">{t("intel.inferredFrom")}</p>
            <div className="flex flex-col gap-2.5">
              {person.inferredSkills.slice(0, 6).map((s) => (
                <div key={s.name} className="flex items-center gap-3">
                  <span className="text-foreground/90 w-40 shrink-0 truncate text-sm">{s.name}</span>
                  <span className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full">
                    <span
                      className="bg-coral block h-full rounded-full"
                      style={{ width: `${s.confidence}%` }}
                    />
                  </span>
                  <span className="text-muted-foreground w-9 shrink-0 text-end text-xs tabular-nums">
                    {s.confidence}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  icon,
  className = "",
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <p className="flex items-center gap-1 text-sm font-semibold text-white">
        {icon}
        <span className="truncate">{value}</span>
      </p>
      <p className="text-[11px] tracking-wide text-white/55 uppercase">{label}</p>
    </div>
  );
}

// Records this expert to the working set (audited). Confirms in place.
function AddToDatabaseButton({ personId }: { personId: string }) {
  const t = useT();
  const [state, setState] = useState<"idle" | "saving" | "done">("idle");

  async function add() {
    if (state !== "idle") return;
    setState("saving");
    try {
      const res = await fetch("/api/intelligence/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personId }),
      });
      setState(res.ok ? "done" : "idle");
    } catch {
      setState("idle");
    }
  }

  return (
    <button
      type="button"
      onClick={add}
      disabled={state !== "idle"}
      className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/10 disabled:cursor-default"
    >
      {state === "done" ? (
        <>
          <Check className="h-3.5 w-3.5" aria-hidden /> {t("intel.added")}
        </>
      ) : state === "saving" ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> {t("intel.adding")}
        </>
      ) : (
        <>
          <Database className="h-3.5 w-3.5" aria-hidden /> {t("intel.addToDatabase")}
        </>
      )}
    </button>
  );
}

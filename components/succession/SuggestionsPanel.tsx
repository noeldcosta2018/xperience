"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { confirmSuggestion, suggestCandidates } from "@/lib/matching/actions";
import type { Suggestion } from "@/lib/matching/engine";

export function SuggestionsPanel({ positionId }: { positionId: string }) {
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [pending, start] = useTransition();

  return (
    <section data-testid="suggestions-panel" className="bg-card rounded-lg border p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide uppercase">AI suggestions</h2>
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-testid="suggest"
          disabled={pending}
          onClick={() => start(async () => setSuggestions(await suggestCandidates(positionId)))}
        >
          {pending ? "Ranking…" : "Suggest candidates"}
        </Button>
      </div>
      <p className="text-muted-foreground mt-1 text-xs">
        Ranked by fit; a human confirms each. Protected attributes (gender,
        demographic tags) are excluded from the signal.
      </p>

      {suggestions && suggestions.length === 0 && (
        <p className="text-muted-foreground mt-3 text-sm" data-testid="no-suggestions">
          No strong matches for this criteria.
        </p>
      )}

      {suggestions && suggestions.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {suggestions.map((s) => (
            <li
              key={s.personId}
              data-testid="suggestion"
              className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{s.fullName}</span>
                  <Badge variant="secondary">score {s.score}</Badge>
                </div>
                <p className="text-muted-foreground text-xs">{s.rationale}</p>
              </div>
              <form action={confirmSuggestion.bind(null, positionId, s.personId)}>
                <Button type="submit" variant="outline" size="sm" data-testid="confirm-suggestion">
                  Add to shortlist
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

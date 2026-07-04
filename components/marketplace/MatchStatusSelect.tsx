"use client";

import { useTransition } from "react";
import { setMatchStatus } from "@/lib/marketplace/actions";
import { useT } from "@/components/i18n/I18nProvider";

const STATUSES = ["SUGGESTED", "SHORTLISTED", "CONTACTED", "PLACED", "DECLINED"] as const;

// Move a candidate match through the marketplace pipeline.
export function MatchStatusSelect({ matchId, status }: { matchId: string; status: string }) {
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <select
      defaultValue={status}
      disabled={pending}
      aria-label={t("mkt.changeStatus")}
      onChange={(e) => {
        const next = e.target.value;
        start(() => setMatchStatus(matchId, next));
      }}
      className="border-border text-muted-foreground h-8 rounded-md border bg-transparent px-2 text-xs outline-none disabled:opacity-60"
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {t(`mkt.matchStatus.${s}`)}
        </option>
      ))}
    </select>
  );
}

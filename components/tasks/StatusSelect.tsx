"use client";

import { useTransition } from "react";
import { setTaskStatus } from "@/lib/tasks/actions";
import { useT } from "@/components/i18n/I18nProvider";

const STATUSES = ["TODO", "IN_PROGRESS", "IN_REVIEW", "BLOCKED", "DONE"] as const;

// Moves a task through the workflow. The card is keyed by id+status upstream, so
// after the action revalidates, the card remounts in its new column.
export function StatusSelect({ taskId, status }: { taskId: string; status: string }) {
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <select
      defaultValue={status}
      disabled={pending}
      aria-label={t("tasks.changeStatus")}
      onChange={(e) => {
        const next = e.target.value;
        start(() => setTaskStatus(taskId, next));
      }}
      className="border-border text-muted-foreground h-8 w-full rounded-md border bg-transparent px-2 text-xs outline-none disabled:opacity-60"
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {t(`tasks.status${s}`)}
        </option>
      ))}
    </select>
  );
}

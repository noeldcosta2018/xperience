"use client";

import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import { createTask } from "@/lib/tasks/actions";
import { useT } from "@/components/i18n/I18nProvider";
import { XperienceButton } from "@/components/ui/xperience-button";

const PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;
const fieldClass =
  "border-input bg-background text-foreground h-9 w-full rounded-md border px-3 text-sm outline-none focus-visible:border-accent-coral";

export function NewTaskForm({ users }: { users: { id: string; name: string }[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  // The returned count changes on a successful create; used as the form key so
  // the form remounts with cleared fields (no in-effect reset needed).
  const [count, formAction, pending] = useActionState(async (prev: number, fd: FormData) => {
    await createTask(fd);
    return prev + 1;
  }, 0);

  if (!open) {
    return (
      <XperienceButton
        type="button"
        variant="primary"
        pill
        leadingIcon={<Plus className="h-4 w-4" />}
        onClick={() => setOpen(true)}
      >
        {t("tasks.new")}
      </XperienceButton>
    );
  }

  return (
    <form
      key={count}
      action={formAction}
      className="bg-card border-border flex w-full flex-col gap-4 rounded-xl border p-5"
    >
      <div className="grid gap-1.5">
        <label htmlFor="t-title" className="text-sm font-medium">
          {t("tasks.formTitle")}
        </label>
        <input
          id="t-title"
          name="title"
          required
          placeholder={t("tasks.formTitlePlaceholder")}
          className={fieldClass}
        />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="t-desc" className="text-sm font-medium">
          {t("tasks.formDescription")}
        </label>
        <textarea id="t-desc" name="description" rows={2} className={fieldClass + " h-auto py-2"} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-1.5">
          <label htmlFor="t-assignee" className="text-sm font-medium">
            {t("tasks.formAssignee")}
          </label>
          <select id="t-assignee" name="assigneeId" defaultValue="" className={fieldClass}>
            <option value="">{t("tasks.unassigned")}</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="t-priority" className="text-sm font-medium">
            {t("tasks.formPriority")}
          </label>
          <select id="t-priority" name="priority" defaultValue="MEDIUM" className={fieldClass}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {t(`tasks.priority${p}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="t-due" className="text-sm font-medium">
            {t("tasks.formDueDate")}
          </label>
          <input id="t-due" type="date" name="dueDate" className={fieldClass} />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="border-border hover:bg-muted rounded-full border px-4 py-1.5 text-sm font-medium"
        >
          {t("tasks.cancel")}
        </button>
        <XperienceButton type="submit" variant="primary" disabled={pending}>
          {t("tasks.create")}
        </XperienceButton>
      </div>
    </form>
  );
}

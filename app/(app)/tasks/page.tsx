import Link from "next/link";
import { Calendar, User2, Link2 } from "lucide-react";
import { getSessionContext } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { listTasks, listAssignableUsers } from "@/lib/tasks/queries";
import { NewTaskForm } from "@/components/tasks/NewTaskForm";
import { StatusSelect } from "@/components/tasks/StatusSelect";

export const metadata = { title: "Tasks · Xperience" };

const COLUMNS = ["TODO", "IN_PROGRESS", "IN_REVIEW", "BLOCKED", "DONE"] as const;
const PRIORITY_CLASS: Record<string, string> = {
  HIGH: "bg-coral/12 text-coral-ink",
  MEDIUM: "bg-[#fbf1de] text-[#7c5410]",
  LOW: "border border-border text-muted-foreground",
};

function fmtDate(d: Date | null): string {
  return d ? new Date(d).toISOString().slice(0, 10) : "";
}

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { t } = await getI18n();
  const ctx = await getSessionContext();
  const { view } = await searchParams;
  const mine = view === "mine";

  const [tasks, users] = await Promise.all([
    listTasks({ mine, userId: ctx?.userId }),
    listAssignableUsers(),
  ]);

  const pill = "rounded-full px-4 py-1.5 transition-colors";
  const pillOn = "bg-coral text-white font-medium";
  const pillOff = "text-muted-foreground hover:text-foreground";

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="xp-serif text-3xl font-medium tracking-tight">{t("tasks.title")}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{t("tasks.subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-muted border-border inline-flex rounded-full border p-1 text-sm">
            <Link href="/tasks" className={`${pill} ${!mine ? pillOn : pillOff}`}>
              {t("tasks.all")}
            </Link>
            <Link href="/tasks?view=mine" className={`${pill} ${mine ? pillOn : pillOff}`}>
              {t("tasks.myTasks")}
            </Link>
          </div>
          <NewTaskForm users={users} />
        </div>
      </header>

      {tasks.length === 0 ? (
        <p className="border-border text-muted-foreground rounded-xl border border-dashed py-16 text-center text-sm">
          {t("tasks.noneAll")}
        </p>
      ) : (
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-[repeat(5,minmax(220px,1fr))] items-start gap-4">
            {COLUMNS.map((col) => {
              const items = tasks.filter((task) => task.status === col);
              return (
                <section key={col}>
                  <div className="mb-3 flex items-center justify-between px-0.5">
                    <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                      {t(`tasks.status${col}`)}
                    </h2>
                    <span className="text-muted-foreground text-xs tabular-nums">{items.length}</span>
                  </div>
                  <div className="flex flex-col gap-3">
                    {items.map((task) => (
                      <article
                        key={`${task.id}-${task.status}`}
                        className="bg-card border-border rounded-xl border p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm leading-snug font-medium">{task.title}</p>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${PRIORITY_CLASS[task.priority]}`}
                          >
                            {t(`tasks.priority${task.priority}`)}
                          </span>
                        </div>
                        {task.description && (
                          <p className="text-muted-foreground mt-1.5 line-clamp-2 text-xs leading-relaxed">
                            {task.description}
                          </p>
                        )}
                        {task.subjectHref && task.subjectLabel && (
                          <Link
                            href={task.subjectHref}
                            className="text-coral-ink mt-2 inline-flex items-center gap-1 text-xs hover:underline"
                          >
                            <Link2 className="h-3 w-3" aria-hidden />
                            {task.subjectLabel}
                          </Link>
                        )}
                        <div className="text-muted-foreground mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          {task.assigneeName && (
                            <span className="inline-flex items-center gap-1">
                              <User2 className="h-3 w-3" aria-hidden />
                              {task.assigneeName}
                            </span>
                          )}
                          {task.dueDate && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Calendar className="h-3 w-3" aria-hidden />
                              {fmtDate(task.dueDate)}
                            </span>
                          )}
                          <span className="text-muted-foreground/70">{task.entityName}</span>
                        </div>
                        <div className="mt-3">
                          <StatusSelect taskId={task.id} status={task.status} />
                        </div>
                      </article>
                    ))}
                    {items.length === 0 && (
                      <p className="text-muted-foreground/60 px-0.5 text-xs">{t("tasks.noTasks")}</p>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

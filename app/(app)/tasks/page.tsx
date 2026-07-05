import Link from "next/link";
import { Calendar, User2, Link2 } from "lucide-react";
import { getSessionContext } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { listTasks, listAssignableUsers } from "@/lib/tasks/queries";
import { NewTaskForm } from "@/components/tasks/NewTaskForm";
import { StatusSelect } from "@/components/tasks/StatusSelect";

export const metadata = { title: "Tasks · Xperience" };

const COLUMNS = ["TODO", "IN_PROGRESS", "IN_REVIEW", "BLOCKED", "DONE"] as const;
// Each status column gets a distinct, theme-adaptive hue (see .xp-col* in globals.css).
const COLUMN_CLASS: Record<(typeof COLUMNS)[number], string> = {
  TODO: "xp-col-todo",
  IN_PROGRESS: "xp-col-progress",
  IN_REVIEW: "xp-col-review",
  BLOCKED: "xp-col-blocked",
  DONE: "xp-col-done",
};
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
    // A kanban wants width. Break out of the app's max-w-6xl to a wider,
    // centred container (capped) so columns get room and card titles stop
    // wrapping to five lines. Full-bleed via the same margin trick as
    // .xp-hero-bleed; the app shell's overflow-x-clip prevents any scroll.
    <div
      className="flex flex-col gap-6"
      style={{
        marginInline: "calc(50% - 50vw)",
        paddingInline: "max(1.5rem, calc((100vw - 88rem) / 2))",
      }}
    >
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
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {COLUMNS.map((col) => {
            const items = tasks.filter((task) => task.status === col);
            return (
              <section
                key={col}
                className={`xp-col ${COLUMN_CLASS[col]} flex flex-col gap-3 rounded-2xl p-3`}
              >
                <div className="flex items-center justify-between px-1 pt-0.5">
                  <h2 className="xp-col-head flex items-center gap-2 text-xs font-semibold tracking-wider uppercase">
                    <span className="xp-col-dot h-2 w-2 rounded-full" aria-hidden />
                    {t(`tasks.status${col}`)}
                  </h2>
                  <span className="xp-col-badge rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums">
                    {items.length}
                  </span>
                </div>
                <div className="flex flex-col gap-3">
                  {items.map((task) => (
                    <article
                      key={`${task.id}-${task.status}`}
                      className="bg-card border-border rounded-xl border p-4"
                    >
                      {/* flow-root contains the float; the priority chip floats
                          to the top-right so only the first title line flows
                          around it and the rest use the full card width. */}
                      <div className="flow-root">
                        <span
                          className={`float-end ms-2 rounded-full px-2 py-0.5 text-[11px] font-medium ${PRIORITY_CLASS[task.priority]}`}
                        >
                          {t(`tasks.priority${task.priority}`)}
                        </span>
                        <p className="text-sm leading-snug font-medium text-pretty">{task.title}</p>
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
                        <span className="text-muted-foreground">{task.entityName}</span>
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
      )}
    </div>
  );
}

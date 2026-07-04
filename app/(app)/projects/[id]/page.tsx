import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { getSessionContext } from "@/lib/auth/session";
import { canEditProfiles } from "@/lib/access/can";
import { getProject, listPeopleForPicker } from "@/lib/projects/queries";
import {
  updateProject,
  softDeleteProject,
  addProjectMember,
  removeProjectMember,
} from "@/lib/projects/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Project · Xperience" };

const STATUSES = ["PLANNING", "ACTIVE", "ON_HOLD", "COMPLETED"] as const;
const inputClass =
  "border-input bg-background text-foreground rounded-md border px-3 py-2 text-sm outline-none focus:border-coral";

function fmtDate(d: Date | null): string {
  return d ? new Date(d).toISOString().slice(0, 10) : "";
}
function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ t }, ctx, project] = await Promise.all([getI18n(), getSessionContext(), getProject(id)]);
  if (!project) notFound();
  const canEdit = ctx ? canEditProfiles(ctx.roleName) : false;
  const people = canEdit ? await listPeopleForPicker() : [];

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4">
        <Link href="/projects" className="text-muted-foreground text-xs hover:underline">
          ← {t("proj.back")}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{t(`proj.status.${project.status}`)}</Badge>
              <span className="text-muted-foreground text-sm">{project.qfEntity.name}</span>
            </div>
            <h1 className="xp-serif mt-2 text-3xl font-medium tracking-tight">{project.name}</h1>
            {(project.startDate || project.endDate) && (
              <p className="text-muted-foreground mt-1 text-sm">
                {fmtDate(project.startDate)}
                {project.endDate ? ` → ${fmtDate(project.endDate)}` : ""}
              </p>
            )}
          </div>
          {canEdit && (
            <form action={softDeleteProject.bind(null, project.id)}>
              <Button type="submit" variant="outline" size="sm" className="rounded-full">
                {t("proj.archive")}
              </Button>
            </form>
          )}
        </div>
        {project.description && (
          <p className="text-foreground/90 max-w-2xl text-sm leading-relaxed">{project.description}</p>
        )}
      </header>

      {/* Edit panel */}
      {canEdit && (
        <details className="bg-card border-border rounded-xl border p-4">
          <summary className="cursor-pointer text-sm font-medium">{t("proj.edit")}</summary>
          <form action={updateProject.bind(null, project.id)} className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-sm font-medium">{t("proj.fieldName")}</span>
              <input name="name" defaultValue={project.name} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">{t("proj.fieldStatus")}</span>
              <select name="status" defaultValue={project.status} className={inputClass}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(`proj.status.${s}`)}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">{t("proj.fieldStart")}</span>
                <input name="startDate" type="date" defaultValue={fmtDate(project.startDate)} className={inputClass} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">{t("proj.fieldEnd")}</span>
                <input name="endDate" type="date" defaultValue={fmtDate(project.endDate)} className={inputClass} />
              </label>
            </div>
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-sm font-medium">{t("proj.fieldDescription")}</span>
              <textarea name="description" rows={3} defaultValue={project.description ?? ""} className={inputClass} />
            </label>
            <div className="sm:col-span-2">
              <Button type="submit" size="sm" className="rounded-full">
                {t("proj.save")}
              </Button>
            </div>
          </form>
        </details>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Team */}
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-sm font-semibold">{t("proj.membersTitle")}</h2>
            <p className="text-muted-foreground mt-1 text-xs">{t("proj.membersIntro")}</p>
          </div>
          {canEdit && (
            <form action={addProjectMember.bind(null, project.id)} className="flex flex-wrap items-center gap-2">
              <select name="personId" required defaultValue="" className={`${inputClass} min-w-40 flex-1`}>
                <option value="" disabled>
                  {t("proj.selectPerson")}
                </option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
              <input name="role" placeholder={t("proj.rolePlaceholder")} className={`${inputClass} min-w-32 flex-1`} />
              <Button type="submit" variant="outline" size="sm">
                {t("proj.addMember")}
              </Button>
            </form>
          )}
          {project.members.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("proj.noMembers")}</p>
          ) : (
            <div className="bg-card border-border overflow-hidden rounded-xl border">
              {project.members.map((m) => (
                <div
                  key={m.id}
                  className="border-border/60 flex items-center justify-between gap-3 border-b p-3 text-sm last:border-0"
                >
                  <div>
                    <Link href={`/people/${m.person.id}`} className="font-medium hover:underline">
                      {m.person.honorific ? `${m.person.honorific} ` : ""}
                      {m.person.fullName}
                    </Link>
                    <p className="text-muted-foreground text-xs">{m.role || t("proj.roleUnset")}</p>
                  </div>
                  {canEdit && (
                    <form action={removeProjectMember.bind(null, m.id)}>
                      <button type="submit" className="text-muted-foreground hover:text-destructive text-xs">
                        {t("proj.remove")}
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Linked interactions */}
        <section className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold">{t("proj.linkedInteractions")}</h2>
          {project.interactions.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("proj.noInteractions")}</p>
          ) : (
            <div className="bg-card border-border overflow-hidden rounded-xl border">
              {project.interactions.map((it) => (
                <div key={it.id} className="border-border/60 flex items-center justify-between gap-3 border-b p-3 text-sm last:border-0">
                  <div>
                    <p className="font-medium">{it.title}</p>
                    <p className="text-muted-foreground text-xs">{titleCase(it.type)}</p>
                  </div>
                  <span className="text-muted-foreground text-xs tabular-nums">{fmtDate(it.startDate)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

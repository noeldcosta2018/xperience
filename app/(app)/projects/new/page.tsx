import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { getSessionContext } from "@/lib/auth/session";
import { canEditProfiles } from "@/lib/access/can";
import { createProject } from "@/lib/projects/actions";
import { Button } from "@/components/ui/button";

export const metadata = { title: "New project · Xperience" };

const STATUSES = ["PLANNING", "ACTIVE", "ON_HOLD", "COMPLETED"] as const;
const inputClass =
  "border-input bg-background text-foreground w-full rounded-md border px-3 py-2 text-sm outline-none focus:border-coral";

export default async function NewProjectPage() {
  const ctx = await getSessionContext();
  if (!ctx || !canEditProfiles(ctx.roleName)) redirect("/projects");
  const { t } = await getI18n();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <header>
        <Link href="/projects" className="text-muted-foreground text-xs hover:underline">
          ← {t("proj.back")}
        </Link>
        <h1 className="xp-serif mt-2 text-3xl font-medium tracking-tight">{t("proj.newTitle")}</h1>
        <p className="text-muted-foreground mt-2 text-sm">{t("proj.newIntro")}</p>
      </header>

      <form action={createProject} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="name" className="text-sm font-medium">
            {t("proj.fieldName")}
          </label>
          <input id="name" name="name" required className={inputClass} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="status" className="text-sm font-medium">
            {t("proj.fieldStatus")}
          </label>
          <select id="status" name="status" defaultValue="ACTIVE" className={inputClass}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`proj.status.${s}`)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="startDate" className="text-sm font-medium">
              {t("proj.fieldStart")}
            </label>
            <input id="startDate" name="startDate" type="date" className={inputClass} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="endDate" className="text-sm font-medium">
              {t("proj.fieldEnd")}
            </label>
            <input id="endDate" name="endDate" type="date" className={inputClass} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="description" className="text-sm font-medium">
            {t("proj.fieldDescription")}
          </label>
          <textarea id="description" name="description" rows={4} className={inputClass} />
        </div>

        <div className="flex gap-2">
          <Button type="submit" className="rounded-full">
            {t("proj.create")}
          </Button>
          <Link
            href="/projects"
            className="text-muted-foreground inline-flex items-center px-3 text-sm hover:underline"
          >
            {t("proj.cancel")}
          </Link>
        </div>
      </form>
    </div>
  );
}

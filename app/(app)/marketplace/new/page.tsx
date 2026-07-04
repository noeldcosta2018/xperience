import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { getSessionContext } from "@/lib/auth/session";
import { canEditProfiles } from "@/lib/access/can";
import { listExpertiseOptions } from "@/lib/marketplace/queries";
import { createOpportunity } from "@/lib/marketplace/actions";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Post an opportunity · Xperience" };

const TYPES = ["GIG", "PROJECT", "MENTORING", "ADVISORY"] as const;
const inputClass =
  "border-input bg-background text-foreground w-full rounded-md border px-3 py-2 text-sm outline-none focus:border-coral";

export default async function NewOpportunityPage() {
  const ctx = await getSessionContext();
  if (!ctx || !canEditProfiles(ctx.roleName)) redirect("/marketplace");
  const { t } = await getI18n();
  const expertise = await listExpertiseOptions();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <header>
        <Link href="/marketplace" className="text-muted-foreground text-xs hover:underline">
          ← {t("mkt.title")}
        </Link>
        <h1 className="xp-serif mt-2 text-3xl font-medium tracking-tight">{t("mkt.postTitle")}</h1>
        <p className="text-muted-foreground mt-2 text-sm">{t("mkt.postIntro")}</p>
      </header>

      <form action={createOpportunity} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="title" className="text-sm font-medium">
            {t("mkt.fieldTitle")}
          </label>
          <input id="title" name="title" required className={inputClass} />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="type" className="text-sm font-medium">
              {t("mkt.fieldType")}
            </label>
            <select id="type" name="type" required className={inputClass} defaultValue="PROJECT">
              {TYPES.map((ty) => (
                <option key={ty} value={ty}>
                  {t(`mkt.type.${ty}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="commitment" className="text-sm font-medium">
              {t("mkt.fieldCommitment")}
            </label>
            <input
              id="commitment"
              name="commitment"
              placeholder={t("mkt.commitmentPlaceholder")}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="startDate" className="text-sm font-medium">
              {t("mkt.fieldStart")}
            </label>
            <input id="startDate" name="startDate" type="date" className={inputClass} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="endDate" className="text-sm font-medium">
              {t("mkt.fieldEnd")}
            </label>
            <input id="endDate" name="endDate" type="date" className={inputClass} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="description" className="text-sm font-medium">
            {t("mkt.fieldDescription")}
          </label>
          <textarea id="description" name="description" rows={4} className={inputClass} />
        </div>

        <fieldset className="flex flex-col gap-2.5">
          <legend className="text-sm font-medium">{t("mkt.fieldExpertise")}</legend>
          <p className="text-muted-foreground text-xs">{t("mkt.expertiseHint")}</p>
          <div className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
            {expertise.map((e) => (
              <label
                key={e.id}
                className="hover:bg-muted flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm"
              >
                <input type="checkbox" name="expertiseIds" value={e.id} className="accent-coral" />
                {e.name}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex gap-2">
          <Button type="submit" className="rounded-full">
            {t("mkt.postSubmit")}
          </Button>
          <Link
            href="/marketplace"
            className="text-muted-foreground inline-flex items-center px-3 text-sm hover:underline"
          >
            {t("mkt.cancel")}
          </Link>
        </div>
      </form>
    </div>
  );
}

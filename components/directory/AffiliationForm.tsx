"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useT } from "@/components/i18n/I18nProvider";

// Add an affiliation (career history) linking the person to an existing org.
// Leave end date empty to mark it current.
export function AffiliationForm({
  action,
  organizations,
}: {
  action: (formData: FormData) => void | Promise<void>;
  organizations: { id: string; name: string }[];
}) {
  const t = useT();
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="grid gap-1.5">
        <Label htmlFor="aff-org">{t("people.colOrganization")}</Label>
        <select
          id="aff-org"
          name="organizationId"
          required
          className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
        >
          <option value="">{t("people.selectOrganization")}</option>
          {organizations.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="aff-role">{t("people.colRole")}</Label>
        <Input id="aff-role" name="role" required placeholder={t("people.rolePlaceholder")} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="aff-start">{t("people.startDate")}</Label>
        <Input id="aff-start" name="startDate" type="date" required />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="aff-end">{t("people.endDate")}</Label>
        <Input id="aff-end" name="endDate" type="date" />
        <p className="text-muted-foreground text-xs">{t("people.endDateHint")}</p>
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" data-testid="add-affiliation">
          {t("people.addAffiliation")}
        </Button>
      </div>
    </form>
  );
}

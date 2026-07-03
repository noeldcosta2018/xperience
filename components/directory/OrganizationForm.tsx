"use client";

import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button, buttonVariants } from "@/components/ui/button";
import { VoiceInput } from "@/components/voice/VoiceInput";
import { useT } from "@/components/i18n/I18nProvider";

export type OrganizationDefaults = {
  id?: string;
  name?: string;
  type?: string;
  locationType?: string;
  country?: string | null;
  region?: string | null;
  website?: string | null;
  primaryContact?: string | null;
  description?: string | null;
  notes?: string | null;
};

export function OrganizationForm({
  action,
  defaults = {},
  submitLabel,
}: {
  action: (formData: FormData) => void | Promise<void>;
  defaults?: OrganizationDefaults;
  submitLabel?: string;
}) {
  const t = useT();
  return (
    <form action={action} className="flex flex-col gap-6">
      <section className="bg-card rounded-lg border p-5">
        <h2 className="mb-4 text-sm font-semibold tracking-wide uppercase">{t("org.form.basics")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="name">{t("org.form.name")}</Label>
            <Input id="name" name="name" required defaultValue={defaults.name ?? ""} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="type">{t("org.form.type")}</Label>
            <select
              id="type"
              name="type"
              defaultValue={defaults.type ?? "NGO"}
              className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
            >
              <option value="GOVERNMENT_BODY">{t("org.type.GOVERNMENT_BODY")}</option>
              <option value="UNIVERSITY">{t("org.type.UNIVERSITY")}</option>
              <option value="NGO">{t("org.type.NGO")}</option>
            </select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="locationType">{t("org.form.locationType")}</Label>
            <select
              id="locationType"
              name="locationType"
              defaultValue={defaults.locationType ?? "LOCAL"}
              className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
            >
              <option value="LOCAL">{t("org.local")}</option>
              <option value="INTERNATIONAL">{t("org.international")}</option>
            </select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="website">{t("org.form.website")}</Label>
            <Input id="website" name="website" defaultValue={defaults.website ?? ""} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="country">{t("org.form.country")}</Label>
            <Input id="country" name="country" defaultValue={defaults.country ?? ""} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="region">{t("org.form.region")}</Label>
            <Input id="region" name="region" defaultValue={defaults.region ?? ""} />
          </div>
        </div>
      </section>

      <section className="bg-card rounded-lg border p-5">
        <h2 className="mb-1 text-sm font-semibold tracking-wide uppercase">{t("org.form.primaryContact")}</h2>
        <p className="text-muted-foreground mb-4 text-xs">{t("org.form.primaryContactNote")}</p>
        <Input name="primaryContact" defaultValue={defaults.primaryContact ?? ""} />
      </section>

      <section className="bg-card rounded-lg border p-5">
        <div className="mb-2 flex items-center justify-between">
          <Label htmlFor="org-description">{t("org.form.description")}</Label>
          <VoiceInput targetId="org-description" />
        </div>
        <Textarea id="org-description" name="description" rows={4} defaultValue={defaults.description ?? ""} />
      </section>

      <section className="bg-card rounded-lg border p-5">
        <div className="mb-2 flex items-center justify-between">
          <Label htmlFor="org-notes">{t("org.form.notes")}</Label>
          <VoiceInput targetId="org-notes" />
        </div>
        <Textarea id="org-notes" name="notes" rows={3} defaultValue={defaults.notes ?? ""} />
      </section>

      <div className="flex items-center gap-3">
        <Button type="submit">{submitLabel ?? t("org.form.save")}</Button>
        <Link
          href={defaults.id ? `/organizations/${defaults.id}` : "/organizations"}
          className={buttonVariants({ variant: "outline" })}
        >
          {t("org.form.cancel")}
        </Link>
      </div>
    </form>
  );
}

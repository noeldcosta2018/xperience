"use client";

import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button, buttonVariants } from "@/components/ui/button";
import { VoiceInput } from "@/components/voice/VoiceInput";
import { useT } from "@/components/i18n/I18nProvider";

export type PositionDefaults = {
  id?: string;
  title?: string;
  type?: string;
  status?: string;
  description?: string | null;
  criteria?: string | null;
};

export function PositionForm({
  action,
  defaults = {},
  submitLabel = "Save",
}: {
  action: (formData: FormData) => void | Promise<void>;
  defaults?: PositionDefaults;
  submitLabel?: string;
}) {
  const t = useT();
  return (
    <form action={action} className="flex flex-col gap-6">
      <section className="bg-card rounded-lg border p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="title">{t("pos.title")}</Label>
            <Input id="title" name="title" required defaultValue={defaults.title ?? ""} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="type">{t("pos.type")}</Label>
            <select
              id="type"
              name="type"
              defaultValue={defaults.type ?? "BOARD_SEAT"}
              className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
            >
              <option value="BOARD_SEAT">{t("pos.typeBoardSeat")}</option>
              <option value="LEADERSHIP">{t("pos.typeLeadership")}</option>
              <option value="ADVISORY">{t("pos.typeAdvisory")}</option>
              <option value="OTHER">{t("pos.typeOther")}</option>
            </select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="status">{t("pos.status")}</Label>
            <select
              id="status"
              name="status"
              defaultValue={defaults.status ?? "OPEN"}
              className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
            >
              <option value="OPEN">{t("pos.statusOpen")}</option>
              <option value="WATCHING">{t("pos.statusWatching")}</option>
              <option value="FILLED">{t("pos.statusFilled")}</option>
              <option value="CLOSED">{t("pos.statusClosed")}</option>
            </select>
          </div>
        </div>
      </section>

      <section className="bg-card rounded-lg border p-5">
        <div className="mb-2 flex items-center justify-between">
          <Label htmlFor="position-description">{t("pos.description")}</Label>
          <VoiceInput targetId="position-description" />
        </div>
        <Textarea id="position-description" name="description" rows={3} defaultValue={defaults.description ?? ""} />
      </section>

      <section className="bg-card rounded-lg border p-5">
        <div className="mb-2 flex items-center justify-between">
          <Label htmlFor="position-criteria">{t("pos.experienceCriteria")}</Label>
          <VoiceInput targetId="position-criteria" />
        </div>
        <Textarea id="position-criteria" name="criteria" rows={3} defaultValue={defaults.criteria ?? ""} />
      </section>

      <div className="flex items-center gap-3">
        <Button type="submit">{submitLabel}</Button>
        <Link
          href={defaults.id ? `/positions/${defaults.id}` : "/positions"}
          className={buttonVariants({ variant: "outline" })}
        >
          {t("pos.cancel")}
        </Link>
      </div>
    </form>
  );
}

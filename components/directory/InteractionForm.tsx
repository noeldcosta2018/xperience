"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { VoiceInput } from "@/components/voice/VoiceInput";
import { useT } from "@/components/i18n/I18nProvider";

const INTERACTION_TYPES = [
  { value: "SPEAKER", key: "people.typeSpeaker" },
  { value: "CONSULTANT", key: "people.typeConsultant" },
  { value: "PANELIST", key: "people.typePanelist" },
  { value: "ADVISOR", key: "people.typeAdvisor" },
  { value: "GRANTEE", key: "people.typeGrantee" },
  { value: "PARTNER", key: "people.typePartner" },
  { value: "OTHER", key: "people.typeOther" },
] as const;

// Add a QF interaction (touchpoint) for a person or organization. Distinct from
// affiliations: this is QF's own relationship log.
export function InteractionForm({
  action,
  subjectType,
  subjectId,
  initiativeTags = [],
}: {
  action: (formData: FormData) => void | Promise<void>;
  subjectType: "PERSON" | "ORGANIZATION";
  subjectId: string;
  initiativeTags?: { id: string; name: string }[];
}) {
  const t = useT();
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="subjectType" value={subjectType} />
      <input type="hidden" name="subjectId" value={subjectId} />
      <div className="grid gap-1.5">
        <Label htmlFor="int-type">{t("people.type")}</Label>
        <select
          id="int-type"
          name="type"
          className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
        >
          {INTERACTION_TYPES.map((it) => (
            <option key={it.value} value={it.value}>
              {t(it.key)}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="int-title">{t("people.titleLabel")}</Label>
        <Input
          id="int-title"
          name="title"
          required
          placeholder={t("people.interactionTitlePlaceholder")}
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="int-start">{t("people.startDate")}</Label>
        <Input id="int-start" name="startDate" type="date" required />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="int-end">{t("people.endDate")}</Label>
        <Input id="int-end" name="endDate" type="date" />
      </div>
      <div className="sm:col-span-2">
        <div className="mb-2 flex items-center justify-between">
          <Label htmlFor="interaction-description">{t("people.description")}</Label>
          <VoiceInput targetId="interaction-description" />
        </div>
        <Textarea id="interaction-description" name="description" rows={3} />
      </div>
      {initiativeTags.length > 0 && (
        <fieldset className="sm:col-span-2">
          <legend className="mb-1 text-sm font-medium">{t("people.linkToInitiatives")}</legend>
          <div className="flex flex-wrap gap-3">
            {initiativeTags.map((t) => (
              <label key={t.id} className="flex items-center gap-1.5 text-sm">
                <input type="checkbox" name="relatedTagIds" value={t.id} />
                {t.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="sm:col-span-2">
        <Button type="submit" data-testid="add-interaction">
          {t("people.addInteraction")}
        </Button>
      </div>
    </form>
  );
}

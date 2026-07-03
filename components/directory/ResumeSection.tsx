"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button, buttonVariants } from "@/components/ui/button";
import { VoiceInput } from "@/components/voice/VoiceInput";
import { updatePersonResume } from "@/lib/directory/actions";
import { useT } from "@/components/i18n/I18nProvider";

// The person's stored resume: their professional history in prose. Separate from
// the affiliation timeline (structured roles) and the QF interaction log. View by
// default; editors can dictate or type an update in place.
export function ResumeSection({
  personId,
  resume,
  canEdit,
}: {
  personId: string;
  resume: string | null;
  canEdit: boolean;
}) {
  const t = useT();
  const [editing, setEditing] = useState(false);

  return (
    <section data-testid="resume" className="bg-card rounded-xl border p-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="xp-serif text-xl font-medium">{t("people.resume")}</h2>
          <p className="text-muted-foreground mt-1 text-xs">
            {t("people.resumeHelper")}
          </p>
        </div>
        {canEdit && !editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            data-testid="edit-resume"
            className={buttonVariants({ variant: "outline", size: "sm", className: "shrink-0 gap-1.5 rounded-full" })}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            {resume ? t("people.editResume") : t("people.addResume")}
          </button>
        )}
      </div>

      {editing ? (
        <form
          action={updatePersonResume.bind(null, personId)}
          onSubmit={() => setEditing(false)}
          className="mt-2 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <label htmlFor="person-resume" className="text-sm font-medium">
              {t("people.resume")}
            </label>
            <VoiceInput targetId="person-resume" />
          </div>
          <Textarea
            id="person-resume"
            name="resume"
            rows={10}
            defaultValue={resume ?? ""}
            placeholder={t("people.resumePlaceholder")}
            className="resize-y"
          />
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm" className="rounded-full">
              {t("people.saveResume")}
            </Button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-full" })}
            >
              {t("people.cancel")}
            </button>
          </div>
        </form>
      ) : resume ? (
        <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap">{resume}</p>
      ) : (
        <p className="text-muted-foreground mt-1 text-sm">{t("people.noResumeYet")}</p>
      )}
    </section>
  );
}

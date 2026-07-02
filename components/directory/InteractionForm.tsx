"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { VoiceInput } from "@/components/voice/VoiceInput";

const INTERACTION_TYPES = [
  "SPEAKER",
  "CONSULTANT",
  "PANELIST",
  "ADVISOR",
  "GRANTEE",
  "PARTNER",
  "OTHER",
];

// Add a QF interaction (touchpoint) for a person or organization. Distinct from
// affiliations — this is QF's own relationship log.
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
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="subjectType" value={subjectType} />
      <input type="hidden" name="subjectId" value={subjectId} />
      <div className="grid gap-1.5">
        <Label htmlFor="int-type">Type</Label>
        <select
          id="int-type"
          name="type"
          className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
        >
          {INTERACTION_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.charAt(0) + t.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="int-title">Title</Label>
        <Input id="int-title" name="title" required placeholder="WISE 2021 keynote" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="int-start">Start date</Label>
        <Input id="int-start" name="startDate" type="date" required />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="int-end">End date</Label>
        <Input id="int-end" name="endDate" type="date" />
      </div>
      <div className="sm:col-span-2">
        <div className="mb-2 flex items-center justify-between">
          <Label htmlFor="interaction-description">Description</Label>
          <VoiceInput targetId="interaction-description" />
        </div>
        <Textarea id="interaction-description" name="description" rows={3} />
      </div>
      {initiativeTags.length > 0 && (
        <fieldset className="sm:col-span-2">
          <legend className="mb-1 text-sm font-medium">Link to initiatives</legend>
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
          Add interaction
        </Button>
      </div>
    </form>
  );
}

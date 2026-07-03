"use client";

import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button, buttonVariants } from "@/components/ui/button";
import { VoiceInput } from "@/components/voice/VoiceInput";
import { ExpertisePicker } from "@/components/directory/ExpertisePicker";

export type PersonDefaults = {
  id?: string;
  fullName?: string;
  honorific?: string | null;
  gender?: string | null;
  primaryEmail?: string | null;
  phone?: string | null;
  locationType?: string;
  country?: string | null;
  region?: string | null;
  bio?: string | null;
  notes?: string | null;
};

export function PersonForm({
  action,
  expertise,
  selectedExpertiseIds = [],
  defaults = {},
  submitLabel = "Save",
}: {
  action: (formData: FormData) => void | Promise<void>;
  expertise: { id: string; name: string }[];
  selectedExpertiseIds?: string[];
  defaults?: PersonDefaults;
  submitLabel?: string;
}) {
  return (
    <form action={action} className="flex flex-col gap-6">
      <section className="bg-card rounded-lg border p-5">
        <h2 className="mb-4 text-sm font-semibold tracking-wide uppercase">Identity</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" name="fullName" required defaultValue={defaults.fullName ?? ""} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="honorific">Honorific</Label>
            <Input id="honorific" name="honorific" placeholder="Dr, Prof" defaultValue={defaults.honorific ?? ""} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="gender">Gender (optional)</Label>
            <select
              id="gender"
              name="gender"
              defaultValue={defaults.gender ?? ""}
              className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
            >
              <option value="">Not specified</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
              <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
            </select>
            <p className="text-muted-foreground text-xs">
              Demographic grouping is done with tags, not this field.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-card rounded-lg border p-5">
        <h2 className="mb-4 text-sm font-semibold tracking-wide uppercase">Location</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-1.5">
            <Label htmlFor="locationType">Location type</Label>
            <select
              id="locationType"
              name="locationType"
              defaultValue={defaults.locationType ?? "LOCAL"}
              className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
            >
              <option value="LOCAL">Local</option>
              <option value="INTERNATIONAL">International</option>
            </select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="country">Country</Label>
            <Input id="country" name="country" defaultValue={defaults.country ?? ""} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="region">Region</Label>
            <Input id="region" name="region" defaultValue={defaults.region ?? ""} />
          </div>
        </div>
      </section>

      <section className="bg-card rounded-lg border p-5">
        <h2 className="mb-1 text-sm font-semibold tracking-wide uppercase">Contact</h2>
        <p className="text-muted-foreground mb-4 text-xs">
          Sensitive fields (field gating is off in v1).
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="primaryEmail">Email</Label>
            <Input id="primaryEmail" name="primaryEmail" type="email" defaultValue={defaults.primaryEmail ?? ""} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" name="phone" defaultValue={defaults.phone ?? ""} />
          </div>
        </div>
      </section>

      <section className="bg-card rounded-lg border p-5">
        <div className="mb-2 flex items-center justify-between">
          <Label htmlFor="person-bio">Bio</Label>
          <VoiceInput targetId="person-bio" />
        </div>
        <Textarea id="person-bio" name="bio" rows={4} defaultValue={defaults.bio ?? ""} />
      </section>

      <section className="bg-card rounded-lg border p-5">
        <div className="mb-2 flex items-center justify-between">
          <Label htmlFor="person-notes">Notes</Label>
          <VoiceInput targetId="person-notes" />
        </div>
        <Textarea id="person-notes" name="notes" rows={3} defaultValue={defaults.notes ?? ""} />
      </section>

      <section className="bg-card rounded-lg border p-5">
        <h2 className="mb-4 text-sm font-semibold tracking-wide uppercase">Expertise</h2>
        <ExpertisePicker options={expertise} selectedIds={selectedExpertiseIds} />
      </section>

      <div className="flex items-center gap-3">
        <Button type="submit">{submitLabel}</Button>
        <Link
          href={defaults.id ? `/people/${defaults.id}` : "/people"}
          className={buttonVariants({ variant: "outline" })}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

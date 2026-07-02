"use client";

import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button, buttonVariants } from "@/components/ui/button";
import { VoiceInput } from "@/components/voice/VoiceInput";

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
  submitLabel = "Save",
}: {
  action: (formData: FormData) => void | Promise<void>;
  defaults?: OrganizationDefaults;
  submitLabel?: string;
}) {
  return (
    <form action={action} className="flex flex-col gap-6">
      <section className="bg-card rounded-lg border p-5">
        <h2 className="mb-4 text-sm font-semibold tracking-wide uppercase">Basics</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required defaultValue={defaults.name ?? ""} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="type">Type</Label>
            <select
              id="type"
              name="type"
              defaultValue={defaults.type ?? "NGO"}
              className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
            >
              <option value="GOVERNMENT_BODY">Government body</option>
              <option value="UNIVERSITY">University</option>
              <option value="NGO">NGO</option>
            </select>
          </div>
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
            <Label htmlFor="website">Website</Label>
            <Input id="website" name="website" defaultValue={defaults.website ?? ""} />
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
        <h2 className="mb-1 text-sm font-semibold tracking-wide uppercase">Primary contact</h2>
        <p className="text-muted-foreground mb-4 text-xs">Sensitive (field gating off in v1).</p>
        <Input name="primaryContact" defaultValue={defaults.primaryContact ?? ""} />
      </section>

      <section className="bg-card rounded-lg border p-5">
        <div className="mb-2 flex items-center justify-between">
          <Label htmlFor="org-description">Description</Label>
          <VoiceInput targetId="org-description" />
        </div>
        <Textarea id="org-description" name="description" rows={4} defaultValue={defaults.description ?? ""} />
      </section>

      <section className="bg-card rounded-lg border p-5">
        <div className="mb-2 flex items-center justify-between">
          <Label htmlFor="org-notes">Notes</Label>
          <VoiceInput targetId="org-notes" />
        </div>
        <Textarea id="org-notes" name="notes" rows={3} defaultValue={defaults.notes ?? ""} />
      </section>

      <div className="flex items-center gap-3">
        <Button type="submit">{submitLabel}</Button>
        <Link
          href={defaults.id ? `/organizations/${defaults.id}` : "/organizations"}
          className={buttonVariants({ variant: "outline" })}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

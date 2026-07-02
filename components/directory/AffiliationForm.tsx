"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

// Add an affiliation (career history) linking the person to an existing org.
// Leave end date empty to mark it current.
export function AffiliationForm({
  action,
  organizations,
}: {
  action: (formData: FormData) => void | Promise<void>;
  organizations: { id: string; name: string }[];
}) {
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="grid gap-1.5">
        <Label htmlFor="aff-org">Organization</Label>
        <select
          id="aff-org"
          name="organizationId"
          required
          className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
        >
          <option value="">Select an organization…</option>
          {organizations.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="aff-role">Role</Label>
        <Input id="aff-role" name="role" required placeholder="Faculty, Director…" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="aff-start">Start date</Label>
        <Input id="aff-start" name="startDate" type="date" required />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="aff-end">End date</Label>
        <Input id="aff-end" name="endDate" type="date" />
        <p className="text-muted-foreground text-xs">Leave empty if this is their current role.</p>
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" data-testid="add-affiliation">
          Add affiliation
        </Button>
      </div>
    </form>
  );
}

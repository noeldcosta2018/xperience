import { getFieldGatingEnabled } from "@/lib/admin/config";
import { setFieldGating } from "@/lib/admin/settings";
import { getSessionContext } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function AdminSettingsPage() {
  const [enabled, ctx] = await Promise.all([getFieldGatingEnabled(), getSessionContext()]);
  const isSuper = ctx?.roleName === "SUPER_ADMIN";

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <section className="bg-card rounded-lg border p-5">
        <div className="mb-2 flex items-center gap-2">
          <h2 className="text-lg font-semibold">Field gating</h2>
          <Badge variant={enabled ? "default" : "secondary"} data-testid="field-gating-status">
            {enabled ? "Enabled" : "Disabled"}
          </Badge>
        </div>
        <p className="text-muted-foreground mb-4 text-sm">
          OFF in v1 — all authenticated users read full profiles, including sensitive
          contact fields. This is the future switch; no fields are gated yet. Turning it
          on will require the field-level read logic (a later phase).
        </p>
        {isSuper ? (
          <form action={setFieldGating.bind(null, !enabled)}>
            <Button type="submit" variant="outline">
              {enabled ? "Disable" : "Enable"} field gating
            </Button>
          </form>
        ) : (
          <p className="text-muted-foreground text-xs">Only a super admin can change this.</p>
        )}
      </section>
    </div>
  );
}

"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { linkPersonEntity, unlinkPersonEntity } from "@/lib/access/actions";
import { useT } from "@/components/i18n/I18nProvider";

// Which QF entities an expert is linked to. Only linked entities can see the
// expert (plus super admins and access grants). Managed by the owner entity
// admin or a super admin. Shown to managers on the profile.
export function EntityLinksManager({
  personId,
  linked,
  entities,
  canManage,
}: {
  personId: string;
  linked: { id: string; name: string }[];
  entities: { id: string; name: string }[];
  canManage: boolean;
}) {
  const t = useT();
  const linkedIds = new Set(linked.map((e) => e.id));
  const available = entities.filter((e) => !linkedIds.has(e.id));

  return (
    <div data-testid="entity-links" className="flex flex-col gap-3 text-sm">
      <p className="text-muted-foreground text-xs">{t("people.entityLinksHelper")}</p>

      <div className="flex flex-wrap gap-2">
        {linked.length === 0 ? (
          <span className="text-muted-foreground">{t("people.noEntityLinks")}</span>
        ) : (
          linked.map((e) => (
            <span key={e.id} data-testid="entity-link" className="inline-flex items-center gap-1.5">
              <Badge variant="secondary">{e.name}</Badge>
              {canManage && (
                <form action={unlinkPersonEntity.bind(null, personId, e.id)}>
                  <button
                    type="submit"
                    aria-label={t("people.unlink")}
                    className="text-muted-foreground hover:text-destructive text-xs"
                  >
                    {t("people.unlink")}
                  </button>
                </form>
              )}
            </span>
          ))
        )}
      </div>

      {canManage && available.length > 0 && (
        <form action={linkPersonEntity.bind(null, personId)} className="flex flex-wrap items-center gap-2">
          <select
            name="entityId"
            required
            defaultValue=""
            className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
          >
            <option value="" disabled>
              {t("people.entityPlaceholder")}
            </option>
            {available.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
          <Button type="submit" variant="outline" size="sm" data-testid="link-entity">
            {t("people.link")}
          </Button>
        </form>
      )}
    </div>
  );
}

"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { assignTag, unassignTag } from "@/lib/directory/tags";
import { useT } from "@/components/i18n/I18nProvider";

type Assigned = {
  id: string;
  tag: { id: string; name: string; category: { name: string } };
};

export function TagManager({
  subjectType,
  subjectId,
  assigned,
  options,
  canManage,
}: {
  subjectType: "PERSON" | "ORGANIZATION";
  subjectId: string;
  assigned: Assigned[];
  options: { id: string; name: string; tags: { id: string; name: string }[] }[];
  canManage: boolean;
}) {
  const t = useT();
  const assignedTagIds = new Set(assigned.map((a) => a.tag.id));

  return (
    <div data-testid="tag-manager" className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {assigned.length === 0 ? (
          <span className="text-muted-foreground text-sm">{t("people.noTagsAssigned")}</span>
        ) : (
          assigned.map((a) => (
            <Badge key={a.id} data-testid="assigned-tag" variant="secondary" className="gap-1.5">
              <span className="text-muted-foreground text-[10px] uppercase">
                {a.tag.category.name}
              </span>
              {a.tag.name}
              {canManage && (
                <form action={unassignTag.bind(null, a.id)} className="inline">
                  <button type="submit" className="hover:text-destructive ms-1" aria-label={t("people.removeTag")}>
                    ×
                  </button>
                </form>
              )}
            </Badge>
          ))
        )}
      </div>

      {canManage && (
        <form
          action={assignTag.bind(null, subjectType, subjectId)}
          className="flex items-center gap-2"
        >
          <select
            name="tagId"
            required
            className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
          >
            <option value="">{t("people.addTagPlaceholder")}</option>
            {options.map((cat) => {
              const available = cat.tags.filter((t) => !assignedTagIds.has(t.id));
              if (available.length === 0) return null;
              return (
                <optgroup key={cat.id} label={cat.name}>
                  {available.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>
          <Button type="submit" variant="outline" size="sm" data-testid="assign-tag">
            {t("people.add")}
          </Button>
        </form>
      )}
    </div>
  );
}

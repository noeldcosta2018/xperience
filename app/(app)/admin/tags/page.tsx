import { listAdminTagCategories } from "@/lib/directory/queries";
import {
  createTag,
  createTagCategory,
  setTagArchived,
  setTagCategoryArchived,
} from "@/lib/admin/tags";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getI18n } from "@/lib/i18n/server";
import { requireSuperAdmin } from "@/lib/auth/session";

export default async function AdminTagsPage() {
  await requireSuperAdmin();
  const { t } = await getI18n();
  const categories = await listAdminTagCategories();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("admin.tags.title")}</h1>
      <p className="text-muted-foreground text-sm">
        {t("admin.tags.intro")}
      </p>

      <form action={createTagCategory} className="flex items-end gap-2">
        <div className="grid gap-1.5">
          <label className="text-sm font-medium" htmlFor="new-category">
            {t("admin.tags.newCategory")}
          </label>
          <Input id="new-category" name="name" required placeholder={t("admin.tags.newCategoryPlaceholder")} />
        </div>
        <Button type="submit" data-testid="add-category">
          {t("admin.tags.addCategory")}
        </Button>
      </form>

      <div className="flex flex-col gap-4">
        {categories.map((cat) => (
          <section
            key={cat.id}
            data-testid="tag-category"
            data-category={cat.name}
            className="bg-card rounded-lg border p-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                {cat.name}
                {cat.archived && <Badge variant="secondary">{t("admin.tags.archived")}</Badge>}
              </h2>
              <form action={setTagCategoryArchived.bind(null, cat.id, !cat.archived)}>
                <Button type="submit" variant="outline" size="sm">
                  {cat.archived ? t("admin.tags.restore") : t("admin.tags.archive")}
                </Button>
              </form>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              {cat.tags.length === 0 ? (
                <span className="text-muted-foreground text-sm">{t("admin.tags.noTags")}</span>
              ) : (
                cat.tags.map((tag) => (
                  <span
                    key={tag.id}
                    className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm"
                  >
                    <span className={tag.archived ? "text-muted-foreground line-through" : ""}>
                      {tag.name}
                    </span>
                    <form action={setTagArchived.bind(null, tag.id, !tag.archived)}>
                      <button type="submit" className="text-muted-foreground hover:text-foreground text-xs">
                        {tag.archived ? t("admin.tags.restoreTag") : t("admin.tags.archiveTag")}
                      </button>
                    </form>
                  </span>
                ))
              )}
            </div>

            <form action={createTag} className="flex items-end gap-2">
              <input type="hidden" name="categoryId" value={cat.id} />
              <Input name="name" required placeholder={t("admin.tags.newTagPlaceholder")} className="max-w-xs" />
              <Button type="submit" variant="outline" size="sm">
                {t("admin.tags.addTag")}
              </Button>
            </form>
          </section>
        ))}
      </div>
    </div>
  );
}

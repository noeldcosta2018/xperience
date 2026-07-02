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

export default async function AdminTagsPage() {
  const categories = await listAdminTagCategories();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Tag categories</h1>
      <p className="text-muted-foreground text-sm">
        Categories and tags are data, not hardcoded. Add or archive without a code change.
      </p>

      <form action={createTagCategory} className="flex items-end gap-2">
        <div className="grid gap-1.5">
          <label className="text-sm font-medium" htmlFor="new-category">
            New category
          </label>
          <Input id="new-category" name="name" required placeholder="e.g. Region focus" />
        </div>
        <Button type="submit" data-testid="add-category">
          Add category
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
                {cat.archived && <Badge variant="secondary">Archived</Badge>}
              </h2>
              <form action={setTagCategoryArchived.bind(null, cat.id, !cat.archived)}>
                <Button type="submit" variant="outline" size="sm">
                  {cat.archived ? "Restore" : "Archive"}
                </Button>
              </form>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              {cat.tags.length === 0 ? (
                <span className="text-muted-foreground text-sm">No tags yet.</span>
              ) : (
                cat.tags.map((t) => (
                  <span
                    key={t.id}
                    className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm"
                  >
                    <span className={t.archived ? "text-muted-foreground line-through" : ""}>
                      {t.name}
                    </span>
                    <form action={setTagArchived.bind(null, t.id, !t.archived)}>
                      <button type="submit" className="text-muted-foreground hover:text-foreground text-xs">
                        {t.archived ? "restore" : "archive"}
                      </button>
                    </form>
                  </span>
                ))
              )}
            </div>

            <form action={createTag} className="flex items-end gap-2">
              <input type="hidden" name="categoryId" value={cat.id} />
              <Input name="name" required placeholder="New tag name" className="max-w-xs" />
              <Button type="submit" variant="outline" size="sm">
                Add tag
              </Button>
            </form>
          </section>
        ))}
      </div>
    </div>
  );
}

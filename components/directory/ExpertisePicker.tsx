"use client";

// Multi-select of the controlled expertise taxonomy. Submits as repeated
// `expertiseIds` form fields.
export function ExpertisePicker({
  options,
  selectedIds = [],
}: {
  options: { id: string; name: string }[];
  selectedIds?: string[];
}) {
  if (options.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        No expertise defined yet (managed in admin).
      </p>
    );
  }
  return (
    <div className="flex flex-wrap gap-3">
      {options.map((opt) => (
        <label key={opt.id} className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="expertiseIds"
            value={opt.id}
            defaultChecked={selectedIds.includes(opt.id)}
          />
          {opt.name}
        </label>
      ))}
    </div>
  );
}

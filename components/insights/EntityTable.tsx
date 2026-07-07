import Link from "next/link";

type Row = { id: string; name: string } & Record<string, number | string | null>;
type Col = { key: string; label: string };

// A scannable, sortable table of every entity across the five metrics. Replaces
// the per-entity radar, which was unreadable with ~80 overlapping series. Each
// cell carries a proportional bar (normalised to the column's max) so relative
// strength reads at a glance; headers sort server-side via a query param.
export function EntityTable({
  rows,
  cols,
  maxes,
  sortKey,
  dir,
  entityLabel,
}: {
  rows: Row[];
  cols: Col[];
  maxes: Record<string, number>;
  sortKey: string;
  dir: "asc" | "desc";
  entityLabel: string;
}) {
  const hrefFor = (key: string) => {
    const nextDir = key === sortKey && dir === "desc" ? "asc" : "desc";
    return `/insights?es=${key}&ed=${nextDir}#by-entity`;
  };

  return (
    <div className="border-border max-h-[460px] overflow-auto rounded-xl border">
      <table className="w-full min-w-[660px] border-collapse text-sm">
        <thead className="sticky top-0 z-10">
          <tr>
            <th
              scope="col"
              className="bg-card border-border text-muted-foreground sticky start-0 z-20 border-b px-3 py-2.5 text-start text-xs font-medium"
            >
              {entityLabel}
            </th>
            {cols.map((c) => {
              const active = c.key === sortKey;
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
                  className="bg-card border-border border-b px-3 py-2.5 text-end text-xs font-medium"
                >
                  <Link
                    href={hrefFor(c.key)}
                    scroll={false}
                    className={`hover:text-coral inline-flex items-center gap-1 transition-colors ${
                      active ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {c.label}
                    <span className="text-[9px] leading-none opacity-70">
                      {active ? (dir === "asc" ? "▲" : "▼") : "↕"}
                    </span>
                  </Link>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-border/60 hover:bg-muted/40 border-b transition-colors last:border-0">
              <th
                scope="row"
                className="bg-card sticky start-0 z-10 max-w-[220px] truncate px-3 py-2 text-start font-medium"
                title={String(r.name)}
              >
                {r.name}
              </th>
              {cols.map((c) => {
                const v = Number(r[c.key] ?? 0);
                const pct = Math.round((v / (maxes[c.key] || 1)) * 100);
                const active = c.key === sortKey;
                return (
                  <td key={c.key} className="px-3 py-2">
                    <div className="bg-muted/40 relative h-6 min-w-[56px] overflow-hidden rounded">
                      {v > 0 && (
                        <div
                          className={`absolute inset-y-0 start-0 rounded ${active ? "bg-coral/30" : "bg-turquoise/30"}`}
                          style={{ width: `${Math.max(5, pct)}%` }}
                        />
                      )}
                      <span className="text-foreground/80 relative flex h-6 items-center justify-end pe-2 text-xs tabular-nums">
                        {v}
                      </span>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

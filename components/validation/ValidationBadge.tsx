import { BadgeCheck, CircleDashed, TriangleAlert } from "lucide-react";

type Status = "UNVERIFIED" | "VERIFIED" | "NEEDS_UPDATE";

const STYLES: Record<Status, string> = {
  VERIFIED: "border-emerald-600/30 bg-emerald-600/10 text-emerald-700",
  NEEDS_UPDATE: "border-amber-600/30 bg-amber-600/10 text-amber-700",
  UNVERIFIED: "border-border bg-muted text-muted-foreground",
};

const ICONS: Record<Status, typeof BadgeCheck> = {
  VERIFIED: BadgeCheck,
  NEEDS_UPDATE: TriangleAlert,
  UNVERIFIED: CircleDashed,
};

// The entity-validation state of a profile, as a labelled pill. Pure and
// presentational so the profile header and the validation queue read the same.
export function ValidationBadge({
  status,
  labels,
  className = "",
}: {
  status: Status;
  labels: Record<Status, string>;
  className?: string;
}) {
  const Icon = ICONS[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${STYLES[status]} ${className}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {labels[status]}
    </span>
  );
}

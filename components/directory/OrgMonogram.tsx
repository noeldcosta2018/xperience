import { initials } from "@/lib/avatar";

// Organization avatar: a monogram (initials) in a turquoise-tinted tile.
export function OrgMonogram({
  name,
  className = "h-10 w-10",
}: {
  name: string;
  className?: string;
}) {
  return (
    <span
      className={`bg-turquoise/15 text-turquoise-ink inline-flex shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${className}`}
    >
      {initials(name)}
    </span>
  );
}

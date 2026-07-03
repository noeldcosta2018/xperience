import { QatarCrest } from "@/components/app/QatarCrest";

// Organization emblem. Every organization in the directory shares the Qatar
// institutional crest (the org name provides the distinction). `name` is kept
// for API compatibility with existing callers.
export function OrgMonogram({
  className = "h-10 w-10",
}: {
  name: string;
  className?: string;
}) {
  return <QatarCrest className={className} />;
}

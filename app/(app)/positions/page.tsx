import Link from "next/link";
import { listPositions } from "@/lib/succession/queries";
import { getSessionContext } from "@/lib/auth/session";
import { canRegisterPositions } from "@/lib/access/can";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/app/PageHeader";

const TYPE_LABEL: Record<string, string> = {
  BOARD_SEAT: "Board seat",
  LEADERSHIP: "Leadership",
  ADVISORY: "Advisory",
  OTHER: "Other",
};

export default async function PositionsPage() {
  const [positions, ctx] = await Promise.all([listPositions(), getSessionContext()]);
  const canRegister = ctx ? canRegisterPositions(ctx.roleName) : false;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Registered positions"
        subtitle="Succession seats across Qatar Foundation, with mapped candidates"
        action={
          canRegister && (
            <Link href="/positions/new" className={buttonVariants({ className: "rounded-full" })}>
              Register position
            </Link>
          )
        }
      />

      {positions.length === 0 ? (
        <p className="text-muted-foreground">No positions yet.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {positions.map((p) => (
            <li key={p.id}>
              <Link
                href={`/positions/${p.id}`}
                className="bg-card hover:border-coral/50 flex flex-col gap-3 rounded-xl border p-5 transition-colors duration-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="font-medium">{p.title}</span>
                  <Badge variant="secondary">{p.status}</Badge>
                </div>
                <div className="text-muted-foreground flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <Badge variant="outline">{TYPE_LABEL[p.type] ?? p.type}</Badge>
                    {p.qfEntity.name}
                  </span>
                  <span className="text-coral-ink font-medium">
                    {p._count.mappings} candidate{p._count.mappings === 1 ? "" : "s"}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

import Link from "next/link";
import { listPositions } from "@/lib/succession/queries";
import { getSessionContext } from "@/lib/auth/session";
import { canRegisterPositions } from "@/lib/access/can";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Registered positions</h1>
        {canRegister && (
          <Link href="/positions/new" className={buttonVariants({})}>
            Register position
          </Link>
        )}
      </div>

      {positions.length === 0 ? (
        <p className="text-muted-foreground">No positions yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {positions.map((p) => (
            <li key={p.id}>
              <Link
                href={`/positions/${p.id}`}
                className="bg-card hover:border-primary/40 flex items-center justify-between rounded-lg border p-4"
              >
                <div>
                  <span className="font-medium">{p.title}</span>
                  <span className="text-muted-foreground ml-2 text-sm">{p.qfEntity.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{TYPE_LABEL[p.type] ?? p.type}</Badge>
                  <Badge variant="secondary">{p.status}</Badge>
                  <span className="text-muted-foreground text-sm">{p._count.mappings} candidates</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

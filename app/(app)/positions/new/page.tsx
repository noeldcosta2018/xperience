import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { canRegisterPositions } from "@/lib/access/can";
import { PositionForm } from "@/components/succession/PositionForm";
import { createPosition } from "@/lib/succession/actions";

export default async function NewPositionPage() {
  const ctx = await getSessionContext();
  if (!ctx || !canRegisterPositions(ctx.roleName)) redirect("/positions");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Register position</h1>
      <PositionForm action={createPosition} submitLabel="Register position" />
    </div>
  );
}

import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { canRegisterPositions } from "@/lib/access/can";
import { PositionForm } from "@/components/succession/PositionForm";
import { createPosition } from "@/lib/succession/actions";
import { getI18n } from "@/lib/i18n/server";

export default async function NewPositionPage() {
  const ctx = await getSessionContext();
  if (!ctx || !canRegisterPositions(ctx.roleName)) redirect("/positions");
  const { t } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("pos.registerPosition")}</h1>
      <PositionForm action={createPosition} submitLabel={t("pos.registerPosition")} />
    </div>
  );
}

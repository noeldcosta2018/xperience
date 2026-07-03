import { notFound, redirect } from "next/navigation";
import { getPosition } from "@/lib/succession/queries";
import { getSessionContext } from "@/lib/auth/session";
import { PositionForm } from "@/components/succession/PositionForm";
import { updatePosition } from "@/lib/succession/actions";
import { getI18n } from "@/lib/i18n/server";

export default async function EditPositionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [position, ctx, { t }] = await Promise.all([
    getPosition(id),
    getSessionContext(),
    getI18n(),
  ]);
  if (!position) notFound();

  const canManage =
    ctx?.roleName === "SUPER_ADMIN" ||
    (ctx?.roleName === "ENTITY_ADMIN" && ctx.qfEntityId === position.qfEntity.id);
  if (!canManage) redirect(`/positions/${id}`);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("pos.editPosition")}</h1>
      <PositionForm
        action={updatePosition.bind(null, id)}
        defaults={{
          id: position.id,
          title: position.title,
          type: position.type,
          status: position.status,
          description: position.description,
          criteria: position.criteria,
        }}
        submitLabel={t("pos.saveChanges")}
      />
    </div>
  );
}

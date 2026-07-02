import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { TopNav } from "@/components/app/TopNav";

// Authenticated app shell. Everything under (app) requires a session.
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getSessionContext();
  if (!ctx) redirect("/login");

  const entity = await prisma.qFEntity.findUnique({ where: { id: ctx.qfEntityId } });

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav
        entityName={entity?.name ?? ""}
        email={ctx.email}
        roleName={ctx.roleName}
      />
      <div className="mx-auto w-full max-w-6xl flex-1 p-6">{children}</div>
    </div>
  );
}

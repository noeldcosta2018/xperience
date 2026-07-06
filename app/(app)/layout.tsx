import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { TopNav } from "@/components/app/TopNav";
import { Footer } from "@/components/app/Footer";
import { HelpBot } from "@/components/chatbot/HelpBot";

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
    <div className="flex min-h-screen flex-col overflow-x-clip">
      {/* Per-theme atmospheric background (gradients, network field, glows).
          Fixed behind all content; styled by [data-theme] in globals.css. */}
      <div className="xp-bg" aria-hidden />
      <TopNav
        entityName={entity?.name ?? ""}
        email={ctx.email}
        roleName={ctx.roleName}
        isMain={ctx.entityIsMain}
      />
      <div className="mx-auto w-full max-w-6xl flex-1 p-6">{children}</div>
      <Footer />
      <HelpBot />
    </div>
  );
}

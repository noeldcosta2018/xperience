import Link from "next/link";
import { headers } from "next/headers";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { getEntityBySlug } from "@/lib/tenant/entity";

export default async function Home() {
  const session = await auth();
  const requestHeaders = await headers();
  const slug = requestHeaders.get("x-qf-entity-slug");
  const doorEntity = slug ? await getEntityBySlug(slug) : null;

  if (!session?.user) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-6 p-8">
        <div>
          <h1 className="text-2xl font-semibold">QF Talent Directory</h1>
          {doorEntity && (
            <p className="text-muted-foreground mt-1 text-sm">
              Entity door: {doorEntity.name}
            </p>
          )}
        </div>
        <Link
          href="/login"
          className="bg-primary text-primary-foreground inline-flex w-fit items-center rounded-md px-4 py-2 text-sm font-medium"
        >
          Sign in
        </Link>
      </main>
    );
  }

  const [userEntity, role, auditCount] = await Promise.all([
    prisma.qFEntity.findUnique({ where: { id: session.user.qfEntityId } }),
    prisma.role.findUnique({ where: { id: session.user.roleId } }),
    prisma.auditLog.count({ where: { userId: session.user.id } }),
  ]);

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-4 p-8">
      <h1 className="text-2xl font-semibold">QF Talent Directory</h1>
      <div className="rounded-lg border p-4 text-sm">
        <p data-testid="user-email">
          Signed in as <strong>{session.user.email}</strong>
        </p>
        <p data-testid="user-entity">
          Entity: <strong>{userEntity?.name ?? "Not set"}</strong>
        </p>
        <p data-testid="user-role">
          Role: <strong>{role?.name ?? "Not set"}</strong>
        </p>
        <p data-testid="audit-count">
          Audit events: <strong>{auditCount}</strong>
        </p>
      </div>
      <div className="flex gap-3">
        <Link
          href="/directory"
          className="bg-primary text-primary-foreground inline-flex items-center rounded-md px-4 py-2 text-sm font-medium"
        >
          Search directory
        </Link>
        <Link
          href="/people"
          className="inline-flex items-center rounded-md border px-4 py-2 text-sm font-medium"
        >
          People
        </Link>
        <Link
          href="/organizations"
          className="inline-flex items-center rounded-md border px-4 py-2 text-sm font-medium"
        >
          Organizations
        </Link>
      </div>
      <form action={handleSignOut}>
        <button
          type="submit"
          className="inline-flex w-fit items-center rounded-md border px-4 py-2 text-sm font-medium"
        >
          Sign out
        </button>
      </form>
    </main>
  );
}

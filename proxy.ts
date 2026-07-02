import { NextResponse, type NextRequest } from "next/server";
import { resolveEntitySlug } from "@/lib/tenant/slug";

// Resolve the QF entity slug from the subdomain (or dev override) and attach it
// as a request header. This sets ACCESS + BRANDING context only — it does NOT
// partition the shared directory data.
// (Next 16 "proxy" convention, formerly "middleware".)
export function proxy(req: NextRequest) {
  const slug = resolveEntitySlug(
    req.headers.get("host"),
    req.nextUrl.searchParams.get("entity"),
  );

  const requestHeaders = new Headers(req.headers);
  if (slug) requestHeaders.set("x-qf-entity-slug", slug);

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  // Skip static assets and the auth API (which must not be rewritten).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/auth).*)"],
};

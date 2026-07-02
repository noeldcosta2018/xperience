import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/db/prisma";
import { writeAudit } from "@/lib/audit";
import { verifyCredentials } from "./credentials";
import { applyTokenToSession, applyUserToToken } from "./callbacks";

// Auth.js configuration. Provider list is a thin array so Microsoft Entra ID
// SSO can be added later without reworking sessions or callbacks.
export const authConfig: NextAuthConfig = {
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (creds) => {
        const email = typeof creds?.email === "string" ? creds.email : "";
        const password = typeof creds?.password === "string" ? creds.password : "";
        if (!email || !password) return null;

        const user = await verifyCredentials(prisma, email, password);
        if (!user) return null;

        // A login is a real mutation: stamp lastLoginAt and write an audit row.
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });
        await writeAudit({
          userId: user.id,
          qfEntityId: user.qfEntityId,
          action: "UPDATE",
          resourceType: "User",
          resourceId: user.id,
          after: { event: "login" },
        });

        return user;
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      // `user` is only present on sign-in; cast to the claim shape it carries.
      return applyUserToToken(
        token,
        user as { id: string; qfEntityId: string; roleId: string } | undefined,
      );
    },
    session({ session, token }) {
      return applyTokenToSession(session, token);
    },
  },
};

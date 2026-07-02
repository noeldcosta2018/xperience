import type { DefaultSession } from "next-auth";

// Augment Auth.js types with the QF tenant/role claims the session carries.
declare module "next-auth" {
  interface User {
    qfEntityId: string;
    roleId: string;
  }

  interface Session {
    user: {
      id: string;
      qfEntityId: string;
      roleId: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId: string;
    qfEntityId: string;
    roleId: string;
  }
}

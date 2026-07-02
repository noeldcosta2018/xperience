import type { Session } from "next-auth";
import type { JWT } from "next-auth/jwt";

type UserClaims = { id: string; qfEntityId: string; roleId: string };

// On sign-in, copy the app claims from the authorized user onto the JWT.
// On later requests `user` is undefined and the token already carries them.
export function applyUserToToken(token: JWT, user?: UserClaims | null): JWT {
  if (user) {
    token.userId = user.id;
    token.qfEntityId = user.qfEntityId;
    token.roleId = user.roleId;
  }
  return token;
}

// Expose the JWT claims on the session so server code reads userId/entity/role.
export function applyTokenToSession(session: Session, token: JWT): Session {
  session.user.id = token.userId;
  session.user.qfEntityId = token.qfEntityId;
  session.user.roleId = token.roleId;
  return session;
}

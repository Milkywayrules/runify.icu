import type { Database } from "@runify/db";
import type { Role } from "@runify/validation";
import { Elysia } from "elysia";
import { AppError } from "../../../lib/errors";
import type { Auth } from "../auth";
import { rolesOf } from "./roles";

export interface Actor {
  id: string;
  name: string;
  email: string;
  roles: Role[];
}

/**
 * The only place roles are enforced. Add `{ allow: ["race_admin"] }` to a route (any listed role
 * passes) or `{ allow: [] }` for "signed in", and read `actor` in the handler.
 */
export const sessionGuard = (auth: Auth, db: Database) =>
  new Elysia({ name: "session-guard" }).macro({
    allow: (roles: Role[]) => ({
      resolve: async ({ request }: { request: Request }) => {
        const found = await auth.api.getSession({ headers: request.headers });
        if (!found) throw new AppError("unauthenticated", "Sign in to continue");
        const actor: Actor = {
          id: found.user.id,
          name: found.user.name,
          email: found.user.email,
          roles: await rolesOf(db, found.user.id),
        };
        if (roles.length > 0 && !roles.some((role) => actor.roles.includes(role)))
          throw new AppError("forbidden", "Your account cannot do this");
        return { actor };
      },
    }),
  });
export type SessionGuard = ReturnType<typeof sessionGuard>;

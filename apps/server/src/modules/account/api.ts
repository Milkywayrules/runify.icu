import type { Me, SignInOptions } from "@runify/validation";
import { Elysia } from "elysia";
import type { Env } from "../../env";
import type { Auth } from "./auth";
import type { SessionGuard } from "./rbac/guard";

export const accountApi = (env: Env, auth: Auth, guard: SessionGuard) =>
  new Elysia()
    .use(guard)
    .all("/auth/*", ({ request }) => auth.handler(request), { parse: "none" })
    .get("/account/sign-in-options", (): SignInOptions => ({ google: !!env.GOOGLE_CLIENT_ID }))
    .get("/account/me", ({ actor }): Me => actor, { allow: [] });

import type { Me } from "@runify/validation";
import { Elysia } from "elysia";
import type { Auth } from "./auth";
import type { SessionGuard } from "./rbac/guard";

export const accountApi = (auth: Auth, guard: SessionGuard) =>
  new Elysia()
    .use(guard)
    .all("/auth/*", ({ request }) => auth.handler(request), { parse: "none" })
    .get("/account/me", ({ actor }): Me => actor, { allow: [] });

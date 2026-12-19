import type { ApiError } from "@runify/validation";
import { sql } from "drizzle-orm";
import { Elysia } from "elysia";
import type { Deps } from "./lib/deps";
import { AppError } from "./lib/errors";
import { accountApi } from "./modules/account/api";
import { createAuth } from "./modules/account/auth";
import { sessionGuard } from "./modules/account/rbac";
import { opsApi } from "./modules/ops/api";
import { raceApi } from "./modules/race/api";

export function createApp(deps: Deps) {
  const auth = createAuth(deps);
  const guard = sessionGuard(auth, deps.db);

  return new Elysia({ prefix: "/api" })
    .onError({ as: "global" }, ({ code, error, set, request }): ApiError => {
      if (error instanceof AppError) {
        set.status = error.status;
        return error.body();
      }
      if (code === "VALIDATION") {
        set.status = 400;
        const fields: Record<string, string> = {};
        for (const issue of error.all as { path?: unknown; message?: string }[]) {
          const path = Array.isArray(issue.path) ? issue.path.join(".") : String(issue.path ?? "");
          fields[path.replace(/^\//, "").replaceAll("/", ".")] ??= issue.message ?? "Invalid";
        }
        return { error: { code: "bad_request", message: "Check the highlighted fields", fields } };
      }
      if (code === "NOT_FOUND") {
        set.status = 404;
        return { error: { code: "not_found", message: "No such endpoint" } };
      }
      if (code === "PARSE") {
        set.status = 400;
        return { error: { code: "bad_request", message: "Malformed request body" } };
      }
      deps.logger.error({ err: error, path: new URL(request.url).pathname }, "unhandled error");
      set.status = 500;
      return { error: { code: "internal", message: "Something went wrong" } };
    })
    .get("/health", async () => {
      await deps.db.execute(sql`select 1`);
      return { ok: true };
    })
    .use(accountApi(deps.env, auth, guard))
    .use(raceApi(deps, guard))
    .use(opsApi(deps, guard));
}
export type App = ReturnType<typeof createApp>;

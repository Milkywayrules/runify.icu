import {
  type Page,
  PlatformSettings,
  SetRoles,
  UserListQuery,
  type UserSummary,
} from "@runify/validation";
import { Elysia } from "elysia";
import type { Deps } from "../../../lib/deps";
import { IdParam } from "../../../lib/params";
import { readSettings } from "../../../lib/settings";
import { type SessionGuard, setRoles } from "../../account/rbac";
import { writeSettings } from "./settings";
import { listUsers, userSummary } from "./users";

const only = { allow: ["platform_super_admin" as const] };

export const platformApi = ({ db }: Deps, guard: SessionGuard) =>
  new Elysia()
    .use(guard)
    .get("/users", ({ query }): Promise<Page<UserSummary>> => listUsers(db, query), {
      ...only,
      query: UserListQuery,
    })
    .put(
      "/users/:id/roles",
      async ({ params, body, actor }): Promise<UserSummary> => {
        await userSummary(db, params.id);
        await setRoles(db, params.id, body.roles, actor.id);
        return userSummary(db, params.id);
      },
      { ...only, params: IdParam, body: SetRoles },
    )
    .get("/settings", (): Promise<PlatformSettings> => readSettings(db), only)
    .put(
      "/settings",
      ({ body, actor }): Promise<PlatformSettings> => writeSettings(db, actor.id, body),
      { ...only, body: PlatformSettings },
    );

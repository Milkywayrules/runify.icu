import { Elysia } from "elysia";
import type { Deps } from "../../lib/deps";
import type { SessionGuard } from "../account/rbac";
import { catalogApi } from "./catalog/api";
import { scheduleApi } from "./schedule/api";
import { suggestionsApi } from "./suggestions/api";

export const raceApi = (deps: Deps, guard: SessionGuard) =>
  new Elysia({ prefix: "/race" })
    .use(guard)
    .use(catalogApi(deps, guard))
    .use(scheduleApi(deps, guard))
    .use(suggestionsApi(deps, guard));

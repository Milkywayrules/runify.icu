import { Elysia } from "elysia";
import type { Deps } from "../../lib/deps";
import type { SessionGuard } from "../account/rbac";
import { catalogApi } from "./catalog/api";
import { filesApi } from "./files/api";
import { scheduleApi } from "./schedule/api";
import { suggestionsApi } from "./suggestions/api";
import { trustApi } from "./trust/api";

export const raceApi = (deps: Deps, guard: SessionGuard) =>
  new Elysia({ prefix: "/race" })
    .use(guard)
    .use(catalogApi(deps, guard))
    .use(filesApi(deps, guard))
    .use(scheduleApi(deps, guard))
    .use(suggestionsApi(deps, guard))
    .use(trustApi(deps, guard));

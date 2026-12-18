import { Elysia } from "elysia";
import type { Deps } from "../../../lib/deps";
import type { SessionGuard } from "../../account/rbac";
import { adminApi } from "./admin";
import { browseApi } from "./browse";

export const catalogApi = (deps: Deps, guard: SessionGuard) =>
  new Elysia().use(browseApi(deps)).use(adminApi(deps, guard));

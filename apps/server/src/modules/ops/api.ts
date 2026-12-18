import { Elysia } from "elysia";
import type { Deps } from "../../lib/deps";
import type { SessionGuard } from "../account/rbac";
import { platformApi } from "./platform/api";

export const opsApi = (deps: Deps, guard: SessionGuard) =>
  new Elysia({ prefix: "/ops" }).use(guard).use(platformApi(deps, guard));

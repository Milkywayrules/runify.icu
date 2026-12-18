import { Elysia } from "elysia";
import type { Deps } from "../../lib/deps";
import type { SessionGuard } from "../account/rbac";

export const raceApi = (_deps: Deps, guard: SessionGuard) =>
  new Elysia({ prefix: "/race" }).use(guard);

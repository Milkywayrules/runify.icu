import {
  type CalendarFeed,
  SaveEntry,
  type ScheduleEntry,
  ScheduleQuery,
  type SeasonSummary,
  UpdateEntry,
} from "@runify/validation";
import { Elysia } from "elysia";
import { todayInJakarta } from "../../../lib/dates";
import type { Deps } from "../../../lib/deps";
import { IdParam } from "../../../lib/params";
import type { SessionGuard } from "../../account/rbac";
import { deleteEntry, listEntries, saveEntry, updateEntry } from "./entries";
import { getFeed, regenerateFeed, renderFeed, revokeFeed } from "./feed";
import { computeSeasonSummary } from "./summary";

const runner = { allow: ["runner" as const] };

const calendarApi = ({ db, env }: Deps) =>
  new Elysia({ prefix: "/calendar" }).get("/:file", async ({ params, set }): Promise<string> => {
    set.headers["content-type"] = "text/calendar; charset=utf-8";
    set.headers["cache-control"] = "private, max-age=900";
    return renderFeed(db, params.file, env.PUBLIC_URL);
  });

const entriesApi = ({ db }: Deps, guard: SessionGuard) =>
  new Elysia({ prefix: "/schedule" })
    .use(guard)
    .get(
      "/",
      ({ query, actor }): Promise<ScheduleEntry[]> => listEntries(db, actor.id, query.visibility),
      { ...runner, query: ScheduleQuery },
    )
    .post(
      "/",
      ({ body, actor }): Promise<ScheduleEntry> => saveEntry(db, actor.id, body.categoryRowId),
      { ...runner, body: SaveEntry },
    )
    .get(
      "/summary",
      async ({ actor }): Promise<SeasonSummary> =>
        computeSeasonSummary(await listEntries(db, actor.id, "active"), todayInJakarta()),
      runner,
    )
    .get("/feed", ({ actor }): Promise<CalendarFeed> => getFeed(db, actor.id), runner)
    .post("/feed", ({ actor }): Promise<CalendarFeed> => regenerateFeed(db, actor.id), runner)
    .delete("/feed", ({ actor }): Promise<CalendarFeed> => revokeFeed(db, actor.id), runner)
    .patch(
      "/:id",
      ({ params, body, actor }): Promise<ScheduleEntry> =>
        updateEntry(db, actor.id, params.id, body),
      { ...runner, params: IdParam, body: UpdateEntry },
    )
    .delete(
      "/:id",
      ({ params, actor }): Promise<{ ok: true }> => deleteEntry(db, actor.id, params.id),
      { ...runner, params: IdParam },
    );

export const scheduleApi = (deps: Deps, guard: SessionGuard) =>
  new Elysia().use(calendarApi(deps)).use(entriesApi(deps, guard));

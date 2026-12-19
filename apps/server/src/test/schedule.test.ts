import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { scheduleEntry } from "@runify/db";
import type { CategoryRow, EditionDetail, ScheduleEntry, SeasonSummary } from "@runify/validation";
import { adminPath, people, publishedEdition } from "./fixtures";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

const SCHEDULE = "/api/race/schedule";
const save = (cookie: string, categoryRowId: string) =>
  h.call<ScheduleEntry>("POST", SCHEDULE, { cookie, body: { categoryRowId } });
const setPublish = (cookie: string, path: string, publishStatus: string) =>
  h.call<EditionDetail>("PUT", adminPath(`${path}/publish-status`), {
    cookie,
    body: { publishStatus },
  });

async function oneRace(title = "Saved Run", extra: Record<string, unknown> = {}) {
  const who = await people(h);
  const edition = await publishedEdition(h, who.admin.cookie, { title, ...extra });
  return { ...who, edition, row: edition.rows[0] as CategoryRow };
}

describe("saving", () => {
  test("anonymous callers are refused, and only visible, uncancelled rows can be saved", async () => {
    const { admin, runner, edition, row } = await oneRace();
    expect((await h.call("GET", SCHEDULE)).status).toBe(401);

    const draft = await h.call<EditionDetail>("POST", adminPath(`/editions/${edition.id}/rows`), {
      cookie: admin.cookie,
      body: { name: "Draft row" },
    });
    const draftRow = draft.body.rows.find((r) => r.name === "Draft row") as CategoryRow;
    expect((await save(runner.cookie, draftRow.id)).status).toBe(404);

    const saved = await save(runner.cookie, row.id);
    expect(saved.status).toBe(200);
    expect(saved.body).toMatchObject({
      runnerStatus: "planned",
      hubVisibility: "active",
      listed: true,
    });
    expect(saved.body.edition.title).toBe("Saved Run");

    const cancelled = await publishedEdition(h, admin.cookie, {
      title: "Gone Run",
      eventStatus: "cancelled",
    });
    expect((await save(runner.cookie, (cancelled.rows[0] as CategoryRow).id)).status).toBe(409);
  });

  test("a duplicate is refused while active and restored while archived", async () => {
    const { runner, row } = await oneRace();
    const first = await save(runner.cookie, row.id);
    expect((await save(runner.cookie, row.id)).status).toBe(409);

    await h.call("PATCH", `${SCHEDULE}/${first.body.id}`, {
      cookie: runner.cookie,
      body: { hubVisibility: "archived" },
    });
    const again = await save(runner.cookie, row.id);
    expect(again.body).toMatchObject({ id: first.body.id, hubVisibility: "active" });
  });

  test("two saves racing leave one entry and exactly one winner", async () => {
    const { runner, row } = await oneRace();
    const results = await Promise.all([
      save(runner.cookie, row.id),
      save(runner.cookie, row.id),
      save(runner.cookie, row.id),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    expect(await h.db.$count(scheduleEntry)).toBe(1);
  });
});

describe("own entries", () => {
  test("a patch changes only the keys sent", async () => {
    const { runner, row } = await oneRace();
    const { body: entry } = await save(runner.cookie, row.id);
    const patch = (body: unknown) =>
      h.call<ScheduleEntry>("PATCH", `${SCHEDULE}/${entry.id}`, { cookie: runner.cookie, body });

    await patch({ notes: "bring gels", priority: "A", runnerStatus: "registered" });
    const pri = await patch({ priority: "B" });
    expect(pri.body).toMatchObject({
      notes: "bring gels",
      priority: "B",
      runnerStatus: "registered",
    });
    const cleared = await patch({ notes: "  ", priority: null });
    expect(cleared.body).toMatchObject({ notes: null, priority: null, runnerStatus: "registered" });
    expect((await patch({})).body.runnerStatus).toBe("registered");
  });

  test("other runners get 404 and nothing changes", async () => {
    const { runner, row } = await oneRace();
    const other = await h.signIn("other@example.com");
    const { body: entry } = await save(runner.cookie, row.id);
    await h.call("PATCH", `${SCHEDULE}/${entry.id}`, {
      cookie: runner.cookie,
      body: { hubVisibility: "archived" },
    });

    const patched = await h.call("PATCH", `${SCHEDULE}/${entry.id}`, {
      cookie: other.cookie,
      body: { notes: "mine now" },
    });
    const deleted = await h.call("DELETE", `${SCHEDULE}/${entry.id}`, { cookie: other.cookie });
    expect([patched.status, deleted.status]).toEqual([404, 404]);
    expect(await h.db.$count(scheduleEntry)).toBe(1);
  });

  test("deleting needs the entry to be archived first", async () => {
    const { runner, row } = await oneRace();
    const { body: entry } = await save(runner.cookie, row.id);
    expect(
      (await h.call("DELETE", `${SCHEDULE}/${entry.id}`, { cookie: runner.cookie })).status,
    ).toBe(409);
    await h.call("PATCH", `${SCHEDULE}/${entry.id}`, {
      cookie: runner.cookie,
      body: { hubVisibility: "archived" },
    });
    expect(
      (await h.call("DELETE", `${SCHEDULE}/${entry.id}`, { cookie: runner.cookie })).body,
    ).toEqual({ ok: true });
    expect(await h.db.$count(scheduleEntry)).toBe(0);
  });

  test("the hub follows the live catalog, keeps unlisted races badged, and sorts undated last", async () => {
    const { admin, runner, edition, row } = await oneRace("Moving Run", {
      startDate: "2099-08-01",
    });
    const undated = await publishedEdition(h, admin.cookie, {
      title: "Whenever Run",
      startDate: null,
    });
    const early = await publishedEdition(h, admin.cookie, {
      title: "Early Run",
      startDate: "2099-02-01",
    });
    for (const id of [undated.rows[0]?.id, row.id, early.rows[0]?.id])
      await save(runner.cookie, id as string);

    await h.call("PATCH", adminPath(`/editions/${edition.id}`), {
      cookie: admin.cookie,
      body: { startDate: "2099-09-09" },
    });
    await setPublish(admin.cookie, `/editions/${edition.id}`, "unpublished");

    const hub = await h.call<ScheduleEntry[]>("GET", SCHEDULE, { cookie: runner.cookie });
    expect(hub.body.map((e) => [e.edition.title, e.listed])).toEqual([
      ["Early Run", true],
      ["Moving Run", false],
      ["Whenever Run", true],
    ]);
    expect(hub.body[1]?.edition.startDate).toBe("2099-09-09");
    const archived = await h.call<ScheduleEntry[]>("GET", `${SCHEDULE}?visibility=archived`, {
      cookie: runner.cookie,
    });
    expect(archived.body).toEqual([]);
  });
});

describe("season summary", () => {
  test("is computed from the runner's active entries", async () => {
    const { admin, runner } = await people(h);
    const a = await publishedEdition(
      h,
      admin.cookie,
      { title: "Alpha Run", startDate: "2099-04-01" },
      [{ name: "10K", feeMin: 250_000 }],
    );
    const b = await publishedEdition(
      h,
      admin.cookie,
      { title: "Beta Run", startDate: "2099-04-08" },
      [{ name: "10K", feeMin: 350_000 }],
    );
    for (const e of [a, b]) await save(runner.cookie, (e.rows[0] as CategoryRow).id);

    const res = await h.call<SeasonSummary>("GET", `${SCHEDULE}/summary`, {
      cookie: runner.cookie,
    });
    expect(res.body.next?.title).toBe("Alpha Run – 10K");
    expect(res.body.clashes).toMatchObject([{ kind: "tight", gapDays: 7 }]);
    expect(res.body.fees).toEqual([{ currency: "IDR", total: 600_000 }]);
  });
});

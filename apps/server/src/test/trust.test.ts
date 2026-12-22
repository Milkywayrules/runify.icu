import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { eventEdition, raceReport } from "@runify/db";
import { auditTrail } from "@runify/db/history";
import type { CheckItem, EditionDetail, Page, RaceReport } from "@runify/validation";
import { asc, eq, or } from "drizzle-orm";
import { adminPath, people, publishedEdition, recorded } from "./fixtures";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

const notice = (cookie: string | undefined, id: string, text = "Start moved to 05.30") =>
  h.call<EditionDetail>("POST", adminPath(`/editions/${id}/notices`), { cookie, body: { text } });
const report = (cookie: string | undefined, editionId: string, text = "The date is wrong") =>
  h.call("POST", "/api/race/reports", { cookie, body: { editionId, text } });
const reports = (cookie: string, status = "open") =>
  h.call<Page<RaceReport>>("GET", adminPath(`/reports?status=${status}`), { cookie });
const checks = async (cookie: string) =>
  (await h.call<Page<CheckItem>>("GET", adminPath("/checks"), { cookie })).body;
const publicRace = async (slug: string) =>
  (await h.call<EditionDetail>("GET", `/api/race/catalog/${slug}`)).body;
const save = (cookie: string, categoryRowId: string) =>
  h.call("POST", "/api/race/schedule", { cookie, body: { categoryRowId } });
const trail = (id: string) =>
  h.db
    .select()
    .from(auditTrail)
    .where(or(eq(auditTrail.entityId, id), eq(auditTrail.parentId, id)))
    .orderBy(asc(auditTrail.at), asc(auditTrail.id));

describe("notices", () => {
  test("only a race admin posts, only on a listed race", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie);
    expect((await notice(undefined, made.id)).status).toBe(401);
    expect((await notice(runner.cookie, made.id)).status).toBe(403);
    const draft = await h.call<EditionDetail>("POST", adminPath("/editions"), {
      cookie: admin.cookie,
      body: { title: "Draft Run", sport: "running" },
    });
    expect((await notice(admin.cookie, draft.body.id)).status).toBe(409);
    expect((await notice(admin.cookie, made.id)).status).toBe(200);
  });

  test("reaches each active saver once, not archived savers, and can be taken down", async () => {
    const { admin, runner } = await people(h);
    const other = await h.signIn("other@example.com");
    const gone = await h.signIn("gone@example.com");
    const made = await publishedEdition(h, admin.cookie, {}, [
      { name: "10K", distanceMeters: 10_000 },
      { name: "5K", distanceMeters: 5_000 },
    ]);
    const [a, b] = made.rows;
    if (!a || !b) throw new Error("rows");
    await save(runner.cookie, a.id);
    await save(runner.cookie, b.id);
    await save(other.cookie, a.id);
    const entry = await h.call<{ id: string }>("POST", "/api/race/schedule", {
      cookie: gone.cookie,
      body: { categoryRowId: a.id },
    });
    await h.call("PATCH", `/api/race/schedule/${entry.body.id}`, {
      cookie: gone.cookie,
      body: { hubVisibility: "archived" },
    });
    const before = (await recorded(h)).length;

    const posted = await notice(admin.cookie, made.id);
    expect(posted.body.notices.map((n) => n.text)).toEqual(["Start moved to 05.30"]);
    const events = (await recorded(h)).slice(before);
    expect(events.map((e) => e.type)).toEqual(["catalog.notice.posted"]);
    expect([...(events[0]?.affectedUserIds ?? [])].sort()).toEqual([runner.id, other.id].sort());
    expect((await publicRace(made.slug)).notices).toHaveLength(1);

    const taken = await h.call<EditionDetail>(
      "DELETE",
      adminPath(`/notices/${posted.body.notices[0]?.id}`),
      { cookie: admin.cookie },
    );
    expect(taken.body.notices).toHaveLength(0);
    expect((await publicRace(made.slug)).notices).toHaveLength(0);
    expect(
      (
        await h.call("DELETE", adminPath(`/notices/${posted.body.notices[0]?.id}`), {
          cookie: admin.cookie,
        })
      ).status,
    ).toBe(404);
    expect((await recorded(h)).slice(before)).toHaveLength(1);

    const seen = (await trail(made.id)).filter((r) => r.entityType === "race_notice");
    expect(seen.map((r) => [r.action, r.parentId])).toEqual([
      ["created", made.id],
      ["deleted", made.id],
    ]);
  });

  test("no event when nobody saved the race", async () => {
    const { admin } = await people(h);
    const made = await publishedEdition(h, admin.cookie);
    await notice(admin.cookie, made.id);
    expect(await recorded(h)).toEqual([]);
  });
});

describe("checking", () => {
  test("publishing counts as a check; marking checked is public and quiet", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie);
    expect(made.checkedAt).not.toBeNull();
    expect(
      (await h.call("PUT", adminPath(`/editions/${made.id}/checked`), { cookie: runner.cookie }))
        .status,
    ).toBe(403);
    await h.db.update(eventEdition).set({ checkedAt: null });
    const done = await h.call<EditionDetail>("PUT", adminPath(`/editions/${made.id}/checked`), {
      cookie: admin.cookie,
    });
    expect(done.body.checkedAt).not.toBeNull();
    expect((await publicRace(made.slug)).checkedAt).toBe(done.body.checkedAt);
    expect(await recorded(h)).toEqual([]);
    const [row] = await h.db.select().from(eventEdition);
    expect(row?.checkedBy).toBe(admin.id);
    const seen = await trail(made.id);
    expect(seen.at(-1)).toMatchObject({ entityType: "event_edition", action: "updated" });
  });

  test("lists upcoming listed races, never checked first, then oldest check, then soonest", async () => {
    const { admin, runner } = await people(h);
    const make = (title: string, extra: Record<string, unknown> = {}) =>
      publishedEdition(h, admin.cookie, { title, ...extra });
    const late = await make("Late", { startDate: "2099-09-01" });
    const soon = await make("Soon", { startDate: "2099-03-01" });
    const old = await make("Old", { startDate: "2099-01-01" });
    const fresh = await make("Fresh", { startDate: "2099-02-01" });
    const past = await make("Past", { startDate: "2000-01-01" });
    const cancelled = await make("Cancelled", { startDate: "2099-04-01" });
    await h.call("PATCH", adminPath(`/editions/${cancelled.id}`), {
      cookie: admin.cookie,
      body: { eventStatus: "cancelled" },
    });
    await h.call("POST", adminPath("/editions"), {
      cookie: admin.cookie,
      body: { title: "Draft", sport: "running" },
    });
    const at = (id: string, d: string | null) =>
      h.db
        .update(eventEdition)
        .set({ checkedAt: d ? new Date(d) : null })
        .where(eq(eventEdition.id, id));
    await at(late.id, null);
    await at(soon.id, null);
    await at(old.id, "2026-01-01");
    await at(fresh.id, "2026-06-01");
    await at(past.id, null);
    await report(runner.cookie, soon.id);

    const page = await checks(admin.cookie);
    expect(page.items.map((i) => i.title)).toEqual(["Soon", "Late", "Old", "Fresh"]);
    expect(page.total).toBe(4);
    expect(page.items[0]?.openReports).toBe(1);
    expect(page.items[1]?.openReports).toBe(0);
    expect((await h.call("GET", adminPath("/checks"), { cookie: runner.cookie })).status).toBe(403);
  });
});

describe("reports", () => {
  test("a signed-in runner reports a listed race only, once, up to five", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie);
    expect((await report(undefined, made.id)).status).toBe(401);
    const draft = await h.call<EditionDetail>("POST", adminPath("/editions"), {
      cookie: admin.cookie,
      body: { title: "Draft Run", sport: "running" },
    });
    expect((await report(runner.cookie, draft.body.id)).status).toBe(404);
    expect((await report(runner.cookie, made.id)).body).toEqual({ ok: true });
    const again = await report(runner.cookie, made.id);
    expect(again.status).toBe(409);
    for (let i = 0; i < 4; i++) {
      const next = await publishedEdition(h, admin.cookie, { title: `Run ${i}` });
      expect((await report(runner.cookie, next.id)).status).toBe(200);
    }
    const sixth = await publishedEdition(h, admin.cookie, { title: "Run six" });
    const refused = await report(runner.cookie, sixth.id);
    expect(refused.status).toBe(409);
    expect(JSON.stringify(refused.body)).toContain("5 reports");
  });

  test("two requests at once make one report", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie);
    const results = await Promise.all([
      report(runner.cookie, made.id),
      report(runner.cookie, made.id),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await h.db.$count(raceReport)).toBe(1);
  });

  test("the queue hides the reporter; closing tells only the reporter and is recorded", async () => {
    const { admin, runner } = await people(h);
    const other = await h.signIn("other@example.com");
    const made = await publishedEdition(h, admin.cookie);
    const second = await publishedEdition(h, admin.cookie, { title: "Second Run" });
    await report(runner.cookie, made.id, "First report");
    await report(other.cookie, second.id, "Second report");
    expect((await h.call("GET", adminPath("/reports"), { cookie: runner.cookie })).status).toBe(
      403,
    );

    const open = await reports(admin.cookie);
    expect(open.body.items.map((r) => r.text)).toEqual(["First report", "Second report"]);
    expect(JSON.stringify(open.body)).not.toContain(runner.id);
    const first = open.body.items[0];
    if (!first) throw new Error("no report");
    const before = (await recorded(h)).length;

    const close = (id: string) =>
      h.call("PUT", adminPath(`/reports/${id}`), {
        cookie: admin.cookie,
        body: { outcome: "fixed", note: "Thanks, corrected" },
      });
    expect((await close(first.id)).body).toEqual({ ok: true });
    expect((await close(first.id)).status).toBe(409);
    const events = (await recorded(h)).slice(before);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      type: "race.report.closed",
      affectedUserIds: [runner.id],
      payload: { outcome: "fixed", note: "Thanks, corrected", editionSlug: made.slug },
    });
    expect((await reports(admin.cookie)).body.items).toHaveLength(1);
    expect((await reports(admin.cookie, "fixed")).body.items[0]?.note).toBe("Thanks, corrected");

    const seen = (await trail(made.id)).filter((r) => r.entityType === "race_report");
    expect(seen.map((r) => [r.action, r.parentId])).toEqual([["reviewed", made.id]]);

    await h.call("PUT", adminPath(`/editions/${second.id}/publish-status`), {
      cookie: admin.cookie,
      body: { publishStatus: "unpublished" },
    });
    const [last] = (await reports(admin.cookie)).body.items;
    await close(last?.id ?? "");
    expect((await recorded(h)).at(-1)?.payload).toMatchObject({ editionSlug: null });
  });
});

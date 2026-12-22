import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { auditTrail } from "@runify/db/history";
import type {
  CategoryRow,
  EditionDetail,
  EditionListItem,
  Page,
  ScheduleEntry,
} from "@runify/validation";
import { asc, eq, or } from "drizzle-orm";
import { addDays, todayInJakarta } from "../lib/dates";
import { adminPath, changesOf, people, publishedEdition, recorded } from "./fixtures";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

const EARLY = "0190a0a0-0000-7000-8000-000000000001";
const LATE = "0190a0a0-0000-7000-8000-000000000002";
const HALF = { name: "Half", distanceMeters: 21_097 };
const TEN = { name: "10K", distanceMeters: 10_000 };

const patch = (cookie: string, id: string, body: unknown) =>
  h.call<EditionDetail>("PATCH", adminPath(`/editions/${id}`), { cookie, body });
const publicRace = async (slug: string) =>
  (await h.call<EditionDetail>("GET", `/api/race/catalog/${slug}`)).body;
const save = async (cookie: string, categoryRowId: string) =>
  (await h.call<ScheduleEntry>("POST", "/api/race/schedule", { cookie, body: { categoryRowId } }))
    .body;
const trail = (id: string) =>
  h.db
    .select()
    .from(auditTrail)
    .where(or(eq(auditTrail.entityId, id), eq(auditTrail.parentId, id)))
    .orderBy(asc(auditTrail.at), asc(auditTrail.id));
const phases = (rows: CategoryRow[]) => [
  {
    id: EARLY,
    name: "Early bird",
    opensOn: "2099-01-01",
    closesOn: "2099-01-31",
    prices: rows.map((r, i) => ({ categoryRowId: r.id, fee: 100_000 * (i + 1), quota: 50 })),
  },
  {
    id: LATE,
    name: "Regular",
    opensOn: "2099-02-01",
    closesOn: "2099-03-15",
    prices: rows.map((r, i) => ({ categoryRowId: r.id, fee: 150_000 * (i + 1), quota: null })),
  },
];

describe("registration phases", () => {
  test("set the window and the fee range, and tell a saver once", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie, {}, [TEN, HALF]);
    await save(runner.cookie, (made.rows[0] as CategoryRow).id);
    const before = (await recorded(h)).length;

    const saved = await patch(admin.cookie, made.id, { phases: phases(made.rows) });
    expect(saved.status).toBe(200);
    expect(saved.body.registrationOpensOn).toBe("2099-01-01");
    expect(saved.body.registrationClosesOn).toBe("2099-03-15");
    expect(saved.body.rows.map((r) => [r.feeMin, r.feeMax])).toEqual([
      [100_000, 150_000],
      [200_000, 300_000],
    ]);

    const events = (await recorded(h)).slice(before);
    expect(events).toHaveLength(1);
    expect(events[0]?.type).toBe("catalog.event_edition.updated");
    expect(changesOf(events[0]).map((c) => c.field)).toEqual([
      "Registration phases",
      "Registration opens",
      "Registration closes",
    ]);
  });

  test("a price taken out of every phase leaves the category too", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie, {}, [TEN, { ...HALF, feeMin: 175_000 }]);
    const [ten, half] = made.rows as [CategoryRow, CategoryRow];
    await save(runner.cookie, ten.id);
    // The half marathon has no price in the phases, so its hand-typed fee is left alone.
    await patch(admin.cookie, made.id, { phases: phases([ten]) });
    const before = (await recorded(h)).length;

    const cleared = phases([ten]).map((p) => ({
      ...p,
      prices: p.prices.map((price) => ({ ...price, fee: null })),
    }));
    const saved = await patch(admin.cookie, made.id, { phases: cleared });
    const fees = saved.body.rows.map((r) => [r.id, r.feeMin, r.feeMax]);
    expect(fees).toContainEqual([ten.id, null, null]);
    expect(fees).toContainEqual([half.id, 175_000, null]);
    expect((await recorded(h)).slice(before)).toHaveLength(1);
    expect((await trail(ten.id)).at(-1)?.changes).toEqual({
      feeMin: { before: 100_000, after: null },
      feeMax: { before: 150_000, after: null },
    });
  });

  test("without phases the fee range is the admin's again, and keeps its last value", async () => {
    const { admin } = await people(h);
    const made = await publishedEdition(h, admin.cookie, {}, [TEN]);
    await patch(admin.cookie, made.id, { phases: phases(made.rows) });
    const saved = await patch(admin.cookie, made.id, { phases: [] });
    expect(saved.body.rows.map((r) => [r.feeMin, r.feeMax])).toEqual([[100_000, 150_000]]);
  });

  test("prices of a category that is not listed stay private", async () => {
    const { admin } = await people(h);
    const made = await publishedEdition(h, admin.cookie, {}, [TEN, HALF]);
    await patch(admin.cookie, made.id, { phases: phases(made.rows) });
    const hidden = made.rows[1] as CategoryRow;
    await h.call("PUT", adminPath(`/rows/${hidden.id}/publish-status`), {
      cookie: admin.cookie,
      body: { publishStatus: "unpublished" },
    });
    const shown = await publicRace(made.slug);
    expect(shown.phases).toHaveLength(2);
    expect(JSON.stringify(shown)).not.toContain(hidden.id);
  });

  test("bad phases are refused with the field that is wrong", async () => {
    const { admin } = await people(h);
    const made = await publishedEdition(h, admin.cookie);
    const other = await publishedEdition(h, admin.cookie, { title: "Other Run" });
    const [early, late] = phases(made.rows);
    for (const [bad, field] of [
      [[{ ...early, closesOn: "2098-12-31" }], "phases.0.closesOn"],
      [[early, { ...late, name: "EARLY BIRD" }], "phases.1.name"],
      [phases(other.rows), "phases.0.prices"],
    ] as const) {
      const answer = await patch(admin.cookie, made.id, { phases: bad });
      expect(answer.status).toBe(400);
      expect(JSON.stringify(answer.body)).toContain(field);
    }
  });

  test("an open end stays open", async () => {
    const { admin } = await people(h);
    const made = await publishedEdition(h, admin.cookie);
    const [early, late] = phases(made.rows);
    const saved = await patch(admin.cookie, made.id, {
      phases: [early, { ...late, closesOn: null }],
    });
    expect(saved.body.registrationClosesOn).toBeNull();
  });
});

describe("race day per distance", () => {
  test("must be one of the race's days, and its change tells savers once", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie, {
      startDate: "2099-08-15",
      endDate: "2099-08-16",
    });
    const row = made.rows[0] as { id: string };
    await h.call("POST", "/api/race/schedule", {
      cookie: runner.cookie,
      body: { categoryRowId: row.id },
    });
    const outside = await h.call<{ error: { fields: Record<string, string> } }>(
      "PATCH",
      adminPath(`/rows/${row.id}`),
      { cookie: admin.cookie, body: { raceDate: "2099-08-17" } },
    );
    expect(outside.status).toBe(400);
    expect(outside.body.error.fields.raceDate).toBe("Must be one of the race's days");
    const set = await h.call<EditionDetail>("PATCH", adminPath(`/rows/${row.id}`), {
      cookie: admin.cookie,
      body: { raceDate: "2099-08-16" },
    });
    expect(set.body.rows[0]?.raceDate).toBe("2099-08-16");
    const told = (await recorded(h)).filter((e) => e.type === "catalog.category_row.updated");
    expect(told).toHaveLength(1);
    expect(JSON.stringify(told[0]?.payload)).toContain("Race day");
  });
});

describe("expected month", () => {
  test("finds and sorts a race without a date, and goes once the date is known", async () => {
    const { admin } = await people(h);
    const titles = async (query: string) =>
      (await h.call<Page<EditionListItem>>("GET", `/api/race/catalog${query}`)).body.items.map(
        (i) => i.title,
      );
    const may = await publishedEdition(h, admin.cookie, {
      title: "Month Run",
      startDate: null,
      expectedMonth: "2099-05",
    });
    await publishedEdition(h, admin.cookie, { title: "April Run", startDate: "2099-04-10" });
    await publishedEdition(h, admin.cookie, { title: "June Run", startDate: "2099-06-10" });
    await publishedEdition(h, admin.cookie, { title: "Someday Run", startDate: null });

    expect(await titles("")).toEqual(["April Run", "Month Run", "June Run", "Someday Run"]);
    expect(await titles("?from=2099-05&to=2099-05")).toEqual(["Month Run"]);

    const dated = await patch(admin.cookie, may.id, { startDate: "2099-05-20" });
    expect(dated.body.expectedMonth).toBeNull();
  });
});

describe("admin-only details", () => {
  test("the source link is private, and banner, map and source stay quiet", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie);
    await save(runner.cookie, (made.rows[0] as CategoryRow).id);
    const before = (await recorded(h)).length;
    const saved = await patch(admin.cookie, made.id, {
      sourceUrl: "https://example.com/where-from",
      banner: { variant: 3, scene: "coast", palette: 2, showName: true },
      mapEmbedUrl:
        '<iframe src="https://www.google.com/maps/embed?pb=!1m18&amp;x=1" width="600"></iframe>',
    });
    expect(saved.body.mapEmbedUrl).toBe("https://www.google.com/maps/embed?pb=!1m18&x=1");
    expect(saved.body.sourceUrl).toBe("https://example.com/where-from");
    expect((await recorded(h)).length).toBe(before);

    const shown = await publicRace(made.slug);
    expect(shown.banner?.scene).toBe("coast");
    expect(shown.saves).toBe(1);
    expect(JSON.stringify(shown)).not.toContain("where-from");
    const hub = await h.call("GET", "/api/race/schedule", { cookie: runner.cookie });
    expect(JSON.stringify(hub.body)).not.toContain("where-from");
  });

  test("a map from anywhere else is refused", async () => {
    const { admin } = await people(h);
    const made = await publishedEdition(h, admin.cookie);
    for (const mapEmbedUrl of [
      "https://evil.example/maps/embed?pb=1",
      "https://www.google.com.evil.example/maps/embed?pb=1",
      "javascript:alert(1)",
    ])
      expect((await patch(admin.cookie, made.id, { mapEmbedUrl })).status).toBe(400);
  });
});

describe("audit trail", () => {
  test("every change leaves one record with old and new values", async () => {
    const { admin } = await people(h);
    const made = await publishedEdition(h, admin.cookie);
    await patch(admin.cookie, made.id, { city: "Bandung" });
    await patch(admin.cookie, made.id, { city: "Bandung" });
    const seen = await trail(made.id);
    expect(seen.map((r) => [r.entityType, r.action])).toEqual([
      ["event_edition", "created"],
      ["category_row", "created"],
      ["category_row", "published"],
      ["event_edition", "published"],
      ["event_edition", "updated"],
    ]);
    expect(seen.at(-1)?.changes).toEqual({ city: { before: null, after: "Bandung" } });
    expect(seen.every((r) => r.actorId === admin.id && r.source === "app")).toBe(true);
  });

  test("a change of roles is recorded", async () => {
    const { runner } = await people(h);
    const boss = await h.signIn("boss@example.com", ["platform_super_admin"]);
    const answer = await h.call("PUT", `/api/ops/users/${runner.id}/roles`, {
      cookie: boss.cookie,
      body: { roles: ["runner", "race_admin"] },
    });
    expect(answer.status).toBe(200);
    const last = (await trail(runner.id)).at(-1);
    expect(last?.actorId).toBe(boss.id);
    expect(last?.changes).toEqual({
      roles: { before: ["runner"], after: ["runner", "race_admin"] },
    });
  });

  test("records cannot be changed or removed", async () => {
    const { admin } = await people(h);
    await publishedEdition(h, admin.cookie);
    const refused = async (run: () => Promise<unknown>) => {
      const error = await run().then(
        () => null,
        (e: Error) => e,
      );
      expect(`${error?.message} ${error?.cause}`).toContain("append-only");
    };
    await refused(() => h.db.update(auditTrail).set({ action: "deleted" }).execute());
    await refused(() => h.db.delete(auditTrail).execute());
    await refused(() => h.db.execute("truncate audit_trail"));
  });
});

describe("finish time", () => {
  const today = todayInJakarta(new Date());
  const entryOn = async (date: string) => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie, { startDate: date });
    const entry = await save(runner.cookie, (made.rows[0] as CategoryRow).id);
    const set = (body: unknown) =>
      h.call<ScheduleEntry>("PATCH", `/api/race/schedule/${entry.id}`, {
        cookie: runner.cookie,
        body,
      });
    return { set };
  };

  test("completes the race, and another status clears it", async () => {
    const { set } = await entryOn(addDays(today, -1));
    const done = await set({ finishSeconds: 3_725 });
    expect([done.body.finishSeconds, done.body.runnerStatus]).toEqual([3_725, "completed"]);
    const changed = await set({ runnerStatus: "dnf" });
    expect([changed.body.finishSeconds, changed.body.runnerStatus]).toEqual([null, "dnf"]);
  });

  test("works on race day and not before it", async () => {
    expect((await (await entryOn(today)).set({ finishSeconds: 60 })).status).toBe(200);
  });
  test("is refused before race day", async () => {
    const answer = await (await entryOn(addDays(today, 1))).set({ finishSeconds: 60 });
    expect(answer.status).toBe(409);
  });
});

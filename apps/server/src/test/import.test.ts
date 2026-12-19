import { afterAll, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { categoryRow, eventEdition } from "@runify/db";
import { auditTrail } from "@runify/db/history";
import type { EditionDetail, ImportCheck, ImportResult } from "@runify/validation";
import { eq } from "drizzle-orm";
import example from "../../../../docs/import/example.json";
import { importJsonSchema } from "../../../../packages/validation/src";
import { importSchemaText } from "../../../../scripts/import-schema";
import * as rows from "../modules/race/catalog/rows";
import { adminPath, people, publishedEdition } from "./fixtures";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

const race = (extra: Record<string, unknown> = {}) => ({
  title: "Import Fun Run",
  sport: "running",
  startDate: "2099-05-02",
  sourceUrl: "https://example.com/import-fun-run",
  ...extra,
});
const check = (cookie: string, races: unknown[]) =>
  h.call<ImportCheck[]>("POST", adminPath("/import/check"), { cookie, body: { races } });
const run = (cookie: string, races: unknown[], chosen: number[]) =>
  h.call<ImportResult>("POST", adminPath("/import"), { cookie, body: { races, chosen } });
const editions = () => h.db.select().from(eventEdition);

describe("checking a file", () => {
  test("a good race is ready, and one wrong race does not block the others", async () => {
    const { admin } = await people(h);
    const result = await check(admin.cookie, [
      race(),
      race({ title: "Other Run", sourceUrl: "https://example.com/o", sport: "swimmin" }),
      race({ title: "Third Run", sourceUrl: "https://example.com/t" }),
    ]);
    expect(result.status).toBe(200);
    expect(result.body.map((c) => c.state)).toEqual(["ready", "wrong", "ready"]);
    expect(result.body[1]?.problems[0]?.path).toBe("sport");
  });

  test("problems carry paths a person can find", async () => {
    const { admin } = await people(h);
    const result = await check(admin.cookie, [
      race({
        endDate: "2099-05-01",
        categories: [{ name: "10K" }, { name: "5K", feeMin: 10, feeMax: 5 }],
        phases: [
          { name: "Early", opensOn: "2099-01-01", prices: [{ category: "Marathon", fee: 1 }] },
        ],
      }),
    ]);
    const twice = await check(admin.cookie, [
      race({ categories: [{ name: "10K" }, { name: "10k" }] }),
    ]);
    expect(twice.body[0]?.problems[0]?.path).toBe("categories.1.name");
    const paths = result.body[0]?.problems.map((p) => p.path) ?? [];
    expect(result.body[0]?.state).toBe("wrong");
    expect(paths).toEqual(
      expect.arrayContaining(["endDate", "categories.1.feeMax", "phases.0.prices.0.category"]),
    );
  });

  test("unknown fields are refused at every level", async () => {
    const { admin } = await people(h);
    const result = await check(admin.cookie, [
      race({ titel: "x" }),
      race({ categories: [{ name: "10K", colour: "red" }] }),
      race({ phases: [{ name: "A", opensOn: "2099-01-01", extra: 1 }] }),
      race({ banner: { variant: 1 } }),
    ]);
    expect(result.body.map((c) => c.problems[0]?.path)).toEqual([
      "titel",
      "categories.0.colour",
      "phases.0.extra",
      "banner",
    ]);
    expect(result.body.every((c) => c.problems[0]?.message === "Unknown field")).toBe(true);
    expect((await check(admin.cookie, [{ races: [] }])).body[0]?.state).toBe("wrong");
  });

  test("a file without races is a clear 400", async () => {
    const { admin } = await people(h);
    expect((await check(admin.cookie, [])).status).toBe(400);
    expect(
      (await h.call("POST", adminPath("/import/check"), { cookie: admin.cookie, body: { a: 1 } }))
        .status,
    ).toBe(400);
  });

  test("duplicates by title, by link, and within the file", async () => {
    const { admin } = await people(h);
    const live = await publishedEdition(h, admin.cookie, {
      title: "Jakarta Marathon",
      startDate: "2099-10-25",
      sourceUrl: "https://example.com/jm",
    });
    const draft = await h.call<EditionDetail>("POST", adminPath("/editions"), {
      cookie: admin.cookie,
      body: { title: "Bandung Run", sport: "running", expectedMonth: "2099-03" },
    });
    const result = await check(admin.cookie, [
      race({ title: "JAKARTA  marathon!", startDate: "2099-12-01", sourceUrl: "https://x.test/a" }),
      race({ title: "Jakarta Marathon", startDate: "2098-10-25", sourceUrl: "https://x.test/b" }),
      race({ title: "Totally New", sourceUrl: "https://example.com/jm/" }),
      race({
        title: "Bàndung Rün",
        startDate: null,
        expectedMonth: "2099-04",
        sourceUrl: "https://x.test/c",
      }),
      race({ title: "Same In File", sourceUrl: "https://x.test/d" }),
      race({ title: "same in file", sourceUrl: "https://x.test/e" }),
    ]);
    const states = result.body.map((c) => c.state);
    expect(states).toEqual(["duplicate", "ready", "duplicate", "duplicate", "ready", "duplicate"]);
    expect(result.body[0]?.duplicates[0]).toMatchObject({ id: live.id, reason: "same title" });
    expect(result.body[2]?.duplicates[0]).toMatchObject({ id: live.id, reason: "same source" });
    expect(result.body[3]?.duplicates[0]).toMatchObject({ id: draft.body.id });
    expect(result.body[5]?.duplicates[0]).toMatchObject({ id: null, fileIndex: 4 });
  });

  test("deleted races are not duplicates", async () => {
    const { admin } = await people(h);
    const made = await h.call<EditionDetail>("POST", adminPath("/editions"), {
      cookie: admin.cookie,
      body: { title: "Import Fun Run", sport: "running", startDate: "2099-05-02" },
    });
    await h.call("DELETE", adminPath(`/editions/${made.body.id}`), { cookie: admin.cookie });
    expect((await check(admin.cookie, [race()])).body[0]?.state).toBe("ready");
  });
});

describe("creating drafts", () => {
  test("only the chosen ones, as drafts that keep their source link", async () => {
    const { admin } = await people(h);
    const files = [race(), race({ title: "Second Run", sourceUrl: "https://example.com/2" })];
    const result = await run(admin.cookie, files, [1]);
    expect(result.status).toBe(200);
    expect(result.body.created.map((c) => c.title)).toEqual(["Second Run"]);
    const all = await editions();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ publishStatus: "draft", sourceUrl: "https://example.com/2" });
  });

  test("a chosen duplicate is created because the admin chose it", async () => {
    const { admin } = await people(h);
    await run(admin.cookie, [race()], [0]);
    expect((await run(admin.cookie, [race()], [0])).status).toBe(200);
    expect(await editions()).toHaveLength(2);
  });

  test("a chosen wrong race refuses the whole request", async () => {
    const { admin } = await people(h);
    const result = await run(
      admin.cookie,
      [race(), race({ title: "x", sourceUrl: "https://e.com/z" })],
      [0, 1],
    );
    expect(result.status).toBe(400);
    expect(JSON.stringify(result.body)).toContain("Nothing was created");
    expect(await editions()).toHaveLength(0);
    expect((await run(admin.cookie, [race()], [3])).status).toBe(400);
  });

  test("phases with prices give the categories their fee range; nothing is published", async () => {
    const { admin } = await people(h);
    const result = await run(admin.cookie, [example.races[0]], [0]);
    expect(result.status).toBe(200);
    const id = result.body.created[0]?.id as string;
    const detail = await h.call<EditionDetail>("GET", adminPath(`/editions/${id}`), {
      cookie: admin.cookie,
    });
    expect(detail.body.publishStatus).toBe("draft");
    expect(detail.body.registrationOpensOn).toBe("2099-05-01");
    expect(detail.body.registrationClosesOn).toBe("2099-09-30");
    expect(detail.body.phases[0]?.prices).toHaveLength(2);
    const tenK = detail.body.rows.find((r) => r.name === "10K");
    const marathon = detail.body.rows.find((r) => r.name === "Marathon");
    expect([tenK?.feeMin, tenK?.feeMax]).toEqual([250000, 300000]);
    expect([marathon?.feeMin, marathon?.feeMax]).toEqual([600000, 750000]);
    expect(detail.body.rows.every((r) => r.publishStatus === "draft")).toBe(true);
    expect((await h.call("GET", `/api/race/catalog/${detail.body.slug}`)).status).toBe(404);
  });

  test("triathlon legs add up to the distance", async () => {
    const { admin } = await people(h);
    const result = await run(admin.cookie, [example.races[1]], [0]);
    const detail = await h.call<EditionDetail>(
      "GET",
      adminPath(`/editions/${result.body.created[0]?.id}`),
      { cookie: admin.cookie },
    );
    expect(detail.body.expectedMonth).toBe("2099-08");
    expect(detail.body.rows.find((r) => r.name === "Sprint")?.distanceMeters).toBe(25_750);
  });

  test("a failure rolls everything back", async () => {
    const { admin } = await people(h);
    const spy = spyOn(rows, "insertRow").mockRejectedValueOnce(new Error("boom"));
    const files = [
      race(),
      race({
        title: "Second Run",
        sourceUrl: "https://example.com/2",
        categories: [{ name: "5K" }],
      }),
    ];
    const result = await run(admin.cookie, files, [0, 1]);
    spy.mockRestore();
    expect(result.status).toBe(500);
    expect(await editions()).toHaveLength(0);
    expect(await h.db.select().from(categoryRow)).toHaveLength(0);
  });

  test("the audit trail says import", async () => {
    const { admin } = await people(h);
    const result = await run(admin.cookie, [example.races[0]], [0]);
    const id = result.body.created[0]?.id as string;
    const trail = await h.db.select().from(auditTrail).where(eq(auditTrail.entityId, id));
    expect(trail.length).toBeGreaterThan(0);
    expect(trail.every((t) => t.source === "import")).toBe(true);
    const rowTrail = (await h.db.select().from(auditTrail)).filter(
      (t) => t.entityType === "category_row" && t.parentId === id,
    );
    expect(rowTrail.length).toBeGreaterThan(0);
    expect(rowTrail.every((t) => t.source === "import")).toBe(true);
  });

  test("200 races with categories in reasonable time", async () => {
    const { admin } = await people(h);
    const files = Array.from({ length: 200 }, (_, i) =>
      race({
        title: `Bulk Run ${i} Edition`,
        sourceUrl: `https://example.com/bulk/${i}`,
        categories: [{ name: "5K" }, { name: "10K" }],
      }),
    );
    const started = performance.now();
    const checked = await check(admin.cookie, files);
    expect(checked.body.every((c) => c.state === "ready")).toBe(true);
    const made = await run(
      admin.cookie,
      files,
      files.map((_, i) => i),
    );
    expect(made.status).toBe(200);
    expect(made.body.created).toHaveLength(200);
    expect(performance.now() - started).toBeLessThan(30_000);
    expect(await h.db.select().from(categoryRow)).toHaveLength(400);
  }, 60_000);
});

describe("roles and files", () => {
  test("only a race admin may check or import", async () => {
    const { runner } = await people(h);
    expect((await check(runner.cookie, [race()])).status).toBe(403);
    expect((await run(runner.cookie, [race()], [0])).status).toBe(403);
    expect((await check("", [race()])).status).toBe(401);
  });

  test("the example passes the check", async () => {
    const { admin } = await people(h);
    const result = await check(admin.cookie, example.races);
    expect(result.body.map((c) => [c.state, c.problems])).toEqual([
      ["ready", []],
      ["ready", []],
    ]);
  });

  test("the schema file is up to date", async () => {
    const file = await Bun.file(
      new URL("../../../../docs/import/races.schema.json", import.meta.url),
    ).text();
    expect(file).toBe(importSchemaText());
    expect(importJsonSchema().title).toBeString();
  });
});

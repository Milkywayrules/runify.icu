import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { registrationAlert, scheduleEntry } from "@runify/db";
import type { CategoryRow, EditionDetail } from "@runify/validation";
import { eq } from "drizzle-orm";
import { addDays, todayInJakarta } from "../lib/dates";
import { sendDueRegistrationAlerts } from "../modules/race/schedule/registration-alerts";
import { adminPath, people, publishedEdition, recorded } from "./fixtures";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

// 09:00 in Jakarta, 02:00 UTC.
const NOW = new Date("2099-03-01T02:00:00Z");
const TODAY = todayInJakarta(NOW);
const inDays = (days: number) => addDays(TODAY, days);
const send = (now = NOW) => sendDueRegistrationAlerts(h.db, now);
const PHASE_A = "11111111-1111-4111-8111-111111111111";
const PHASE_B = "22222222-2222-4222-8222-222222222222";

const TEN = { name: "10K", distanceMeters: 10_000 };
const HALF = { name: "21K", distanceMeters: 21_097 };

async function race(edition: Record<string, unknown> = {}, saveCount = 1) {
  const who = await people(h);
  const made = await publishedEdition(
    h,
    who.admin.cookie,
    { title: "Alert Run", startDate: inDays(60), ...edition },
    [TEN, HALF],
  );
  for (const row of made.rows.slice(0, saveCount))
    await h.call("POST", "/api/race/schedule", {
      cookie: who.runner.cookie,
      body: { categoryRowId: row.id },
    });
  const patch = (body: Record<string, unknown>) =>
    h.call<EditionDetail>("PATCH", adminPath(`/editions/${made.id}`), {
      cookie: who.admin.cookie,
      body,
    });
  return { ...who, made, patch };
}
const alerts = async () =>
  (await recorded(h)).filter((e) => e.type === "schedule.registration.alert");
const priced = (rows: CategoryRow[]) =>
  rows.map((r) => ({ categoryRowId: r.id, fee: 1, quota: null }));
const phase = (
  id: string,
  name: string,
  opensOn: string,
  closesOn: string | null,
  prices = [],
) => ({
  id,
  name,
  opensOn,
  closesOn,
  prices,
});

describe("without phases", () => {
  for (const [label, opens, closes, moment, date] of [
    ["the day before opening", 1, 20, "opens_tomorrow", 1],
    ["opening day", 0, 20, "opens_today", 0],
    ["three days before closing", -5, 3, "closes_soon", 3],
    ["two days before closing (catch-up)", -5, 2, "closes_soon", 2],
  ] as const)
    test(label, async () => {
      const { runner, made, patch } = await race();
      await patch({ registrationOpensOn: inDays(opens), registrationClosesOn: inDays(closes) });
      expect(await send()).toBe(1);
      const [event, ...rest] = await alerts();
      expect(rest).toEqual([]);
      expect(event?.affectedUserIds).toEqual([runner.id]);
      expect(event?.payload).toEqual({
        editionId: made.id,
        editionTitle: "Alert Run",
        editionSlug: made.slug,
        phaseName: null,
        moment,
        date: inDays(date),
      });
      const [row] = await h.db.select().from(registrationAlert);
      expect(row?.phaseKey).toBe("all");
    });

  test("other days are silent", async () => {
    const { patch } = await race();
    await patch({ registrationOpensOn: inDays(2), registrationClosesOn: inDays(10) });
    expect(await send()).toBe(0);
    await patch({ registrationOpensOn: inDays(-1), registrationClosesOn: inDays(1) });
    expect(await send()).toBe(0);
    await patch({ registrationOpensOn: inDays(-3), registrationClosesOn: inDays(4) });
    expect(await send()).toBe(0);
  });

  test("nothing before 07:00 in Jakarta", async () => {
    const { patch } = await race();
    await patch({ registrationOpensOn: inDays(0), registrationClosesOn: inDays(10) });
    expect(await send(new Date("2099-02-28T22:00:00Z"))).toBe(0);
  });
});

describe("with phases", () => {
  test("each phase alerts on its own with its name", async () => {
    const { made, patch } = await race();
    await patch({
      phases: [
        phase(PHASE_A, "Early bird", inDays(-10), inDays(3)),
        phase(PHASE_B, "Regular", inDays(4), inDays(30)),
      ],
    });
    expect(await send()).toBe(1);
    expect((await alerts()).map((e) => e.payload)).toMatchObject([
      { phaseName: "Early bird", moment: "closes_soon", date: inDays(3) },
    ]);
    // Three days on, the second phase opens tomorrow.
    expect(await send(new Date(NOW.getTime() + 3 * 86_400_000))).toBe(1);
    expect((await alerts()).at(-1)?.payload).toMatchObject({
      phaseName: "Regular",
      moment: "opens_tomorrow",
      editionId: made.id,
    });
    const keys = (await h.db.select().from(registrationAlert)).map((r) => r.phaseKey).sort();
    expect(keys).toEqual([PHASE_A, PHASE_B]);
  });

  test("a phase that closes while the next opens sends both", async () => {
    const { patch } = await race();
    await patch({
      phases: [
        phase(PHASE_A, "Early bird", inDays(-10), inDays(3)),
        phase(PHASE_B, "Regular", inDays(1), inDays(30)),
      ],
    });
    expect(await send()).toBe(2);
  });

  test("a phase priced for other categories is not for this runner", async () => {
    const { made, patch } = await race();
    const [ten, half] = made.rows as [CategoryRow, CategoryRow];
    await patch({
      phases: [
        phase(PHASE_A, "Half only", inDays(0), inDays(30), priced([half]) as never),
        phase(PHASE_B, "Ten", inDays(0), inDays(30), priced([ten]) as never),
      ],
    });
    expect(await send()).toBe(1);
    expect((await alerts()).map((e) => e.payload)).toMatchObject([{ phaseName: "Ten" }]);
  });

  test("a phase without prices is for everyone", async () => {
    const { patch } = await race();
    await patch({ phases: [phase(PHASE_A, "Open", inDays(0), null)] });
    expect(await send()).toBe(1);
  });
});

describe("who and what", () => {
  const open = (days = 0) => ({
    registrationOpensOn: inDays(days),
    registrationClosesOn: inDays(30),
  });

  test("only planned and active entries", async () => {
    const { patch, runner } = await race();
    await patch(open());
    for (const set of [
      { runnerStatus: "registered" as const },
      { hubVisibility: "archived" as never },
    ]) {
      await h.db.update(scheduleEntry).set(set).where(eq(scheduleEntry.userId, runner.id));
      expect(await send()).toBe(0);
    }
    await h.db
      .update(scheduleEntry)
      .set({ runnerStatus: "planned", hubVisibility: "active" })
      .where(eq(scheduleEntry.userId, runner.id));
    expect(await send()).toBe(1);
  });

  test("unpublished or cancelled races are silent", async () => {
    const { patch, made, admin } = await race();
    await patch(open());
    await h.call("PUT", adminPath(`/editions/${made.id}/publish-status`), {
      cookie: admin.cookie,
      body: { publishStatus: "unpublished" },
    });
    expect(await send()).toBe(0);
    await h.call("PUT", adminPath(`/editions/${made.id}/publish-status`), {
      cookie: admin.cookie,
      body: { publishStatus: "published" },
    });
    await patch({ eventStatus: "cancelled" });
    expect(await send()).toBe(0);
  });

  test("an unpublished category row is silent", async () => {
    const { patch, made, admin } = await race();
    await patch(open());
    await h.call("PUT", adminPath(`/rows/${made.rows[0]?.id}/publish-status`), {
      cookie: admin.cookie,
      body: { publishStatus: "unpublished" },
    });
    expect(await send()).toBe(0);
  });

  test("two saved categories give one alert", async () => {
    const { patch } = await race({}, 2);
    await patch(open());
    expect(await send()).toBe(1);
    expect(await alerts()).toHaveLength(1);
  });
});

describe("never twice", () => {
  test("a second run sends nothing; a moved date sends again", async () => {
    const { patch } = await race();
    await patch({ registrationOpensOn: inDays(1), registrationClosesOn: inDays(30) });
    expect(await send()).toBe(1);
    expect(await send()).toBe(0);
    await patch({ registrationOpensOn: inDays(1), registrationClosesOn: inDays(30) });
    expect(await alerts()).toHaveLength(1);
    // Date moves: opens on a different day, so the next day's alert is a new one.
    await patch({ registrationOpensOn: inDays(0), registrationClosesOn: inDays(30) });
    expect(await send()).toBe(1);
    expect(await alerts()).toHaveLength(2);
  });

  test("two concurrent runs give one alert", async () => {
    const { patch } = await race();
    await patch({ registrationOpensOn: inDays(0), registrationClosesOn: inDays(30) });
    const [a, b] = await Promise.all([send(), send()]);
    expect(a + b).toBe(1);
    expect(await alerts()).toHaveLength(1);
  });
});

import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { eventOutbox, raceReminder } from "@runify/db";
import type { CategoryRow, EditionDetail } from "@runify/validation";
import { eq } from "drizzle-orm";
import { addDays, todayInJakarta } from "../lib/dates";
import { startRacePasses } from "../modules/race/passes";
import { sendDueReminders, stageFor } from "../modules/race/schedule/reminders";
import { adminPath, people, publishedEdition, recorded } from "./fixtures";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

// 09:00 in Jakarta, 02:00 UTC.
const NOW = new Date("2099-03-01T02:00:00Z");
const TODAY = todayInJakarta(NOW);
const inDays = (days: number) => addDays(TODAY, days);
const send = (now = NOW) => sendDueReminders(h.db, now);

async function savedRace(days: number, edition: Record<string, unknown> = {}) {
  const who = await people(h);
  const made = await publishedEdition(h, who.admin.cookie, {
    title: "Soon Run",
    startDate: inDays(days),
    ...edition,
  });
  const row = made.rows[0] as CategoryRow;
  const save = (rowId = row.id) =>
    h.call("POST", "/api/race/schedule", {
      cookie: who.runner.cookie,
      body: { categoryRowId: rowId },
    });
  await save();
  return { ...who, made, row, save };
}
const reminders = async () =>
  (await recorded(h)).filter((e) => e.type === "schedule.race.reminder");

describe("stages", () => {
  test("a stage fires on its day and the day after, and on no other", () => {
    const hits = Array.from({ length: 40 }, (_, d) => [d, stageFor(d)] as const).filter(
      ([, stage]) => stage !== null,
    );
    expect(hits).toEqual([
      [2, 3],
      [3, 3],
      [6, 7],
      [7, 7],
      [13, 14],
      [14, 14],
      [29, 30],
      [30, 30],
    ]);
  });

  for (const [days, stage] of [
    [30, 30],
    [29, 30],
    [14, 14],
    [13, 14],
    [7, 7],
    [6, 7],
    [3, 3],
    [2, 3],
  ] as const)
    test(`${days} days out sends the ${stage}-day reminder`, async () => {
      const { runner } = await savedRace(days);
      expect(await send()).toBe(1);
      const [event, ...rest] = await reminders();
      expect(rest).toEqual([]);
      expect(event?.affectedUserIds).toEqual([runner.id]);
      expect(event?.payload).toMatchObject({
        editionTitle: "Soon Run",
        stage,
        daysUntil: days,
        startDate: inDays(days),
        racePack: null,
      });
    });

  test("days between stages send nothing, and a race saved 20 days out gets no 30-day message", async () => {
    await savedRace(20);
    expect(await send()).toBe(0);
    expect(await reminders()).toEqual([]);
  });

  test("a past or undated race gets nothing", async () => {
    await savedRace(-3);
    expect(await send()).toBe(0);
  });
});

describe("sending once", () => {
  test("a second run, or two at once, sends nothing more", async () => {
    await savedRace(14);
    const [a, b] = await Promise.all([send(), send()]);
    expect(a + b).toBe(1);
    expect(await send()).toBe(0);
    expect(await send(new Date(NOW.getTime() + 3600_000))).toBe(0);
    expect(await reminders()).toHaveLength(1);
    expect(await h.db.$count(raceReminder)).toBe(1);
  });

  test("the grace day does not repeat a reminder sent the day before", async () => {
    await savedRace(14);
    await send();
    expect(await send(new Date(NOW.getTime() + 86_400_000))).toBe(0);
    expect(await h.db.$count(raceReminder)).toBe(1);
  });

  test("two saved categories give one reminder", async () => {
    const who = await people(h);
    const made = await publishedEdition(h, who.admin.cookie, { startDate: inDays(7) }, [
      { name: "5K" },
      { name: "10K" },
    ]);
    for (const row of made.rows)
      await h.call("POST", "/api/race/schedule", {
        cookie: who.runner.cookie,
        body: { categoryRowId: row.id },
      });
    expect(await send()).toBe(1);
    expect(await reminders()).toHaveLength(1);
  });

  test("saved categories with their own collection days are named in one reminder", async () => {
    const who = await people(h);
    const made = await publishedEdition(h, who.admin.cookie, { startDate: inDays(3) }, [
      { name: "5K", distanceMeters: 5_000, racePackStartsOn: inDays(1), racePackEndsOn: inDays(1) },
      {
        name: "10K",
        distanceMeters: 10_000,
        racePackStartsOn: inDays(2),
        racePackEndsOn: inDays(2),
      },
    ]);
    for (const row of made.rows)
      await h.call("POST", "/api/race/schedule", {
        cookie: who.runner.cookie,
        body: { categoryRowId: row.id },
      });
    expect(await send()).toBe(1);
    const sent = await reminders();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.payload).toMatchObject({
      packDays: [
        { rowName: "5K", startsOn: inDays(1), endsOn: inDays(1) },
        { rowName: "10K", startsOn: inDays(2), endsOn: inDays(2) },
      ],
    });
  });

  test("one event per race and stage lists every runner", async () => {
    const { made, row } = await savedRace(7);
    const other = await h.signIn("other@example.com");
    await h.call("POST", "/api/race/schedule", {
      cookie: other.cookie,
      body: { categoryRowId: row.id },
    });
    expect(made.rows).toHaveLength(1);
    expect(await send()).toBe(2);
    const [event, ...rest] = await reminders();
    expect(rest).toEqual([]);
    expect(event?.affectedUserIds).toHaveLength(2);
  });

  test("a moved date can remind again", async () => {
    const { admin, made } = await savedRace(7);
    await send();
    await h.call("PATCH", adminPath(`/editions/${made.id}`), {
      cookie: admin.cookie,
      body: { startDate: inDays(3) },
    });
    expect(await send()).toBe(1);
    expect(await reminders()).toHaveLength(2);
  });

  test("recorded events match the reminders claimed", async () => {
    await savedRace(7);
    await send();
    const [outbox, claimed] = await Promise.all([
      h.db.$count(eventOutbox, eq(eventOutbox.type, "schedule.race.reminder")),
      h.db.$count(raceReminder),
    ]);
    expect(outbox).toBe(claimed);
  });
});

describe("who is left out", () => {
  test("only planned and registered entries count", async () => {
    const { runner } = await savedRace(7);
    const entry = await h.call<{ id: string }[]>("GET", "/api/race/schedule", {
      cookie: runner.cookie,
    });
    const id = entry.body[0]?.id;
    const set = (runnerStatus: string) =>
      h.call("PATCH", `/api/race/schedule/${id}`, {
        cookie: runner.cookie,
        body: { runnerStatus },
      });
    for (const status of ["skipped", "completed", "dnf"]) {
      await set(status);
      expect(await send()).toBe(0);
    }
    await set("registered");
    expect(await send()).toBe(1);
  });

  test("archived entries are skipped", async () => {
    const { runner } = await savedRace(7);
    const entry = await h.call<{ id: string }[]>("GET", "/api/race/schedule", {
      cookie: runner.cookie,
    });
    await h.call("PATCH", `/api/race/schedule/${entry.body[0]?.id}`, {
      cookie: runner.cookie,
      body: { hubVisibility: "archived" },
    });
    expect(await send()).toBe(0);
  });

  test("cancelled, postponed and unpublished races are skipped", async () => {
    const { admin, made } = await savedRace(7);
    const status = (body: unknown) =>
      h.call("PATCH", adminPath(`/editions/${made.id}`), { cookie: admin.cookie, body });
    for (const eventStatus of ["cancelled", "postponed"]) {
      await status({ eventStatus });
      expect(await send()).toBe(0);
    }
    await status({ eventStatus: "scheduled" });
    await h.call("PUT", adminPath(`/editions/${made.id}/publish-status`), {
      cookie: admin.cookie,
      body: { publishStatus: "unpublished" },
    });
    expect(await send()).toBe(0);
    await h.call("PUT", adminPath(`/editions/${made.id}/publish-status`), {
      cookie: admin.cookie,
      body: { publishStatus: "published" },
    });
    expect(await send()).toBe(1);
  });

  test("an unpublished category is skipped", async () => {
    const { admin, row } = await savedRace(7);
    await h.call<EditionDetail>("PUT", adminPath(`/rows/${row.id}/publish-status`), {
      cookie: admin.cookie,
      body: { publishStatus: "unpublished" },
    });
    expect(await send()).toBe(0);
  });
});

describe("time of day", () => {
  test("nothing goes out before 07:00 in Jakarta", async () => {
    await savedRace(7);
    // 06:59 in Jakarta is 23:59 UTC the day before.
    const early = new Date(`${addDays(TODAY, -1)}T23:59:00Z`);
    expect(await send(early)).toBe(0);
    expect(await reminders()).toEqual([]);
    expect(await send(new Date(`${TODAY}T00:00:00Z`))).toBe(1);
  });
});

describe("content", () => {
  test("the race pack travels with the event when something is set", async () => {
    await savedRace(3, {
      racePackStartsOn: inDays(1),
      racePackEndsOn: inDays(2),
      racePackVenue: "Hall A",
    });
    await send();
    const [event] = await reminders();
    expect(event?.payload).toMatchObject({
      racePack: { startsOn: inDays(1), endsOn: inDays(2), venue: "Hall A" },
    });
  });
});

describe("runner", () => {
  test("starts, runs every pass on the real clock, and stops cleanly", async () => {
    await savedRace(7);
    const stop = startRacePasses(h);
    await stop();
    expect(await reminders()).toEqual([]);
  });
});

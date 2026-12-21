import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { entryFile, eventEdition, scheduleEntry, storageCleanup } from "@runify/db";
import type { DomainEvent } from "@runify/events";
import type { CategoryRow, ScheduleEntry } from "@runify/validation";
import { eq } from "drizzle-orm";
import { addDays } from "../lib/dates";
import { runAfterRaceSteps } from "../modules/race/schedule/after-race";
import { people, publishedEdition, recorded } from "./fixtures";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

const RACE_DAY = "2099-03-01";
/** 09:00 in Jakarta, `n` days after the race. */
const day = (n: number) => new Date(`${addDays(RACE_DAY, n)}T02:00:00Z`);
const run = (n: number) => runAfterRaceSteps(h.db, day(n));

type After = Extract<DomainEvent, { type: "schedule.race.after" }>["payload"];
const messages = async (): Promise<After[]> =>
  (await recorded(h)).flatMap((e) => (e.type === "schedule.race.after" ? [e.payload] : []));

async function finishedRace(entry: Partial<typeof scheduleEntry.$inferInsert> = {}) {
  const { admin, runner } = await people(h);
  const made = await publishedEdition(h, admin.cookie, { startDate: RACE_DAY });
  const saved = await h.call<ScheduleEntry>("POST", "/api/race/schedule", {
    cookie: runner.cookie,
    body: { categoryRowId: (made.rows[0] as CategoryRow).id },
  });
  const id = saved.body.id;
  if (Object.keys(entry).length > 0)
    await h.db.update(scheduleEntry).set(entry).where(eq(scheduleEntry.id, id));
  let n = 0;
  const add = (kind: "paper" | "medal" | "photo" | "certificate", addedOn = -5) =>
    h.db.insert(entryFile).values({
      entryId: id,
      userId: runner.id,
      kind,
      name: `${kind}.pdf`,
      contentType: "application/pdf",
      size: 10,
      storageKey: `test/${++n}`,
      createdAt: day(addedOn),
      createdBy: runner.id,
      updatedBy: runner.id,
    });
  const files = async () => (await h.db.select().from(entryFile)).map((f) => f.storageKey).sort();
  const keep = (keepFiles: boolean) =>
    h.call("PATCH", `/api/race/schedule/${id}`, { cookie: runner.cookie, body: { keepFiles } });
  const move = (startDate: string) =>
    h.db.update(eventEdition).set({ startDate }).where(eq(eventEdition.id, made.id));
  return { id, add, files, keep, move };
}

describe("asking", () => {
  test("comes the day after the race, once, with what is still empty", async () => {
    const { add } = await finishedRace({ finishSeconds: 3_600 });
    await add("medal");
    await run(0);
    expect(await messages()).toEqual([]);
    await run(1);
    await run(1);
    await run(2);
    const sent = await messages();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      step: "ask",
      missing: ["certificate", "photos"],
      fileCount: 0,
      deletesOn: null,
    });
  });

  test("names the distance only when the runner saved more than one of the race", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(h, admin.cookie, { startDate: RACE_DAY }, [
      { name: "5K" },
      { name: "10K" },
    ]);
    const save = (n: number, cookie: string) =>
      h.call("POST", "/api/race/schedule", {
        cookie,
        body: { categoryRowId: (made.rows[n] as CategoryRow).id },
      });
    const other = await h.signIn("other@example.com");
    await Promise.all([save(0, runner.cookie), save(1, runner.cookie), save(0, other.cookie)]);
    await run(1);
    const names = (await messages()).map((m) => m.rowName ?? "none").sort();
    expect(names).toEqual(["10K", "5K", "none"]);
  });

  test("a distance run on the first day of a two-day race is asked about the next day", async () => {
    const { admin, runner } = await people(h);
    const made = await publishedEdition(
      h,
      admin.cookie,
      { startDate: RACE_DAY, endDate: addDays(RACE_DAY, 1) },
      [{ name: "10K", raceDate: RACE_DAY }, { name: "Half" }],
    );
    for (const row of made.rows)
      await h.call("POST", "/api/race/schedule", {
        cookie: runner.cookie,
        body: { categoryRowId: (row as CategoryRow).id },
      });
    await run(1);
    expect((await messages()).map((m) => m.rowName)).toEqual(["10K"]);
    await run(2);
    expect((await messages()).map((m) => m.rowName).sort()).toEqual(["10K", "Half"]);
  });

  test("two passes at once ask once", async () => {
    await finishedRace();
    await Promise.all([run(1), run(1), run(1)]);
    expect(await messages()).toHaveLength(1);
  });

  test("skipped races, races that did not happen and old races stay quiet", async () => {
    const { id, move } = await finishedRace({ runnerStatus: "skipped" });
    await run(1);
    await h.db
      .update(scheduleEntry)
      .set({ runnerStatus: "completed" })
      .where(eq(scheduleEntry.id, id));
    await h.db.update(eventEdition).set({ eventStatus: "cancelled" });
    await run(1);
    await h.db.update(eventEdition).set({ eventStatus: "scheduled" });
    await move(addDays(RACE_DAY, -15));
    await run(0);
    expect(await messages()).toEqual([]);
  });

  test("a race that was not finished is only asked about its papers", async () => {
    const { add } = await finishedRace({ runnerStatus: "dnf" });
    await run(1);
    expect(await messages()).toEqual([]);
    await add("paper", 1);
    await run(2);
    expect((await messages())[0]).toMatchObject({ missing: [], fileCount: 1 });
  });
});

describe("race papers", () => {
  test("are deleted on day 30 after two messages that named the date", async () => {
    const { add, files } = await finishedRace();
    await add("paper");
    await add("paper");
    await add("medal");
    for (let n = 0; n < 30; n++) await run(n);
    expect(await files()).toHaveLength(3);
    const before = await messages();
    expect(before.map((m) => [m.step, m.fileCount, m.deletesOn])).toEqual([
      ["ask", 2, addDays(RACE_DAY, 30)],
      ["remind", 2, addDays(RACE_DAY, 30)],
    ]);
    await run(30);
    expect(await files()).toEqual(["test/3"]);
    expect((await h.db.select().from(storageCleanup)).map((c) => c.storageKey).sort()).toEqual([
      "test/1",
      "test/2",
    ]);
    expect((await messages()).at(-1)).toMatchObject({ step: "deleted", fileCount: 2 });
    await run(31);
    expect(await messages()).toHaveLength(3);
  });

  test("get the full warning time when the service was down", async () => {
    const { add, files } = await finishedRace();
    await add("paper");
    await run(40);
    await run(45);
    expect(await files()).toHaveLength(1);
    await run(46);
    await run(68);
    expect(await files()).toHaveLength(1);
    expect((await messages()).at(-1)?.deletesOn).toBe(addDays(RACE_DAY, 69));
    await run(69);
    expect(await files()).toEqual([]);
  });

  test("added after the reminder are not deleted with the others", async () => {
    const { add, files } = await finishedRace();
    await add("paper");
    await run(1);
    await run(7);
    await add("paper", 20);
    await run(30);
    await run(60);
    expect(await files()).toEqual(["test/2"]);
  });

  test("stay when the runner keeps them, and a change of mind starts a new countdown", async () => {
    const { add, files, keep } = await finishedRace();
    await add("paper");
    await run(1);
    await run(7);
    await keep(true);
    await run(30);
    await run(90);
    expect(await files()).toHaveLength(1);
    expect(await messages()).toHaveLength(2);
    await keep(false);
    await run(91);
    expect((await messages()).at(-1)).toMatchObject({
      step: "remind",
      deletesOn: addDays(RACE_DAY, 114),
    });
    await run(113);
    expect(await files()).toHaveLength(1);
    await run(114);
    expect(await files()).toEqual([]);
  });

  test("survive when the race gets a later date", async () => {
    const { add, files, move } = await finishedRace();
    await add("paper");
    await run(1);
    await run(7);
    await move(addDays(RACE_DAY, 20));
    for (const n of [19, 21, 30]) await run(n);
    expect(await files()).toHaveLength(1);
    expect((await messages()).map((m) => m.step)).toEqual(["ask", "remind", "ask", "remind"]);
  });
});

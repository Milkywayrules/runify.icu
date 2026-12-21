import { expect, test } from "bun:test";
import type { ScheduleEntry } from "@runify/validation";
import { mostUrgent, nextRaces, raceName } from "./ask";
import { startGoals } from "./goals";
import { todosOf } from "./todo";

const TODAY = "2026-12-19";
let count = 0;
function entry(
  startDate: string | null,
  edition: Partial<ScheduleEntry["edition"]> = {},
  rest: Partial<Omit<ScheduleEntry, "edition">> = {},
) {
  const id = `e${++count}`;
  return {
    id,
    runnerStatus: "planned",
    finishSeconds: null,
    keepFiles: false,
    files: [],
    row: { name: "10K", racePackStartsOn: null, racePackEndsOn: null },
    ...rest,
    edition: {
      id: `race-${id}`,
      title: `Race ${id}`,
      startDate,
      endDate: null,
      expectedMonth: null,
      eventStatus: "scheduled",
      registrationOpensOn: null,
      registrationClosesOn: null,
      racePackStartsOn: null,
      racePackEndsOn: null,
      ...edition,
    },
  } as unknown as ScheduleEntry;
}

test("asks about a closing date first, then a finish time, then a clash", () => {
  const closing = entry("2027-02-01", { registrationClosesOn: "2026-12-26" });
  const ran = entry("2026-12-18");
  const a = entry("2027-03-01");
  const b = entry("2027-03-05");
  const clashes = [
    { entryIds: [a.id, b.id] as [string, string], kind: "tight" as const, gapDays: 4 },
  ];
  expect(mostUrgent([a, b, ran, closing], clashes, TODAY)).toMatchObject({
    kind: "closing",
    entry: closing,
    days: 7,
  });
  expect(mostUrgent([a, b, ran], clashes, TODAY)).toEqual({ kind: "finish", entry: ran });
  expect(mostUrgent([a, b], clashes, TODAY)).toMatchObject({
    kind: "clash",
    title: "Only 4 days between two races",
  });
  expect(mostUrgent([a, b], [], TODAY)).toBeNull();
});

test("asks what to do with the papers once the race is over", () => {
  const files = [{ id: "1", kind: "paper" }] as ScheduleEntry["files"];
  const done = { finishSeconds: 3000, runnerStatus: "completed" as const, files };
  const ran = entry("2026-12-18", {}, done);
  expect(mostUrgent([ran], [], TODAY)).toEqual({ kind: "papers", entry: ran });
  expect(mostUrgent([entry("2026-12-18", {}, { ...done, keepFiles: true })], [], TODAY)).toBeNull();
  expect(mostUrgent([entry("2026-12-19", {}, done)], [], TODAY)).toBeNull();
});

test("stays quiet when there is nothing to answer", () => {
  const quiet = [
    entry("2026-12-19"),
    entry("2026-12-01"),
    entry("2026-12-18", {}, { finishSeconds: 3000, runnerStatus: "completed" }),
    entry("2026-12-18", {}, { runnerStatus: "dnf" }),
    entry("2026-12-18", {}, { runnerStatus: "skipped" }),
    entry("2026-12-18", { eventStatus: "cancelled" }),
    entry("2027-02-01", { registrationClosesOn: "2026-12-27" }),
    entry("2027-02-01", { registrationClosesOn: "2026-12-20" }, { runnerStatus: "registered" }),
  ];
  expect(mostUrgent(quiet, [], TODAY)).toBeNull();
});

test("the next five races, those without a firm date last", () => {
  const later = entry("2027-05-01");
  const soon = entry("2027-01-01");
  const summer = entry(null, { expectedMonth: "2028-07" });
  const cancelled = entry("2027-01-02", { eventStatus: "cancelled" });
  const postponed = entry("2026-12-25", { eventStatus: "postponed" });
  expect(nextRaces([summer, postponed, later, cancelled, soon], TODAY)).toEqual([
    soon,
    later,
    summer,
    postponed,
  ]);
  const many = [1, 2, 3, 4, 5, 6].map((day) => entry(`2027-01-0${day}`));
  expect(nextRaces(many, TODAY)).toHaveLength(5);
});

test("lists what is left, and nothing when all is done", () => {
  const texts = (e: ScheduleEntry) =>
    todosOf(e, TODAY).map((todo) => `${todo.done ? "x" : "-"} ${todo.text}`);
  const pack = { racePackStartsOn: "2027-01-28", racePackEndsOn: "2027-01-30" };
  expect(texts(entry("2027-02-01", { registrationClosesOn: "2027-01-10", ...pack }))).toEqual([
    "- Register by 10 January",
    "- Collect race pack, 28 to 30 January",
  ]);
  expect(texts(entry("2027-02-01", pack, { runnerStatus: "registered" }))).toEqual([
    "x Registered",
    "- Collect race pack, 28 to 30 January",
  ]);
  expect(texts(entry("2027-02-01", {}, { runnerStatus: "registered" }))).toEqual([]);
  expect(texts(entry("2027-02-01", { registrationOpensOn: "2027-01-02" }))).toEqual([
    "- Register from 2 January",
  ]);
  expect(texts(entry("2027-02-01", { registrationClosesOn: "2026-12-18" }))).toEqual([
    "- Registration has closed",
  ]);
});

test("the start list follows what the runner really did", () => {
  const none = startGoals([], false);
  expect(none.map((goal) => goal.done)).toEqual([false, false, false, false]);
  expect(none[1]?.href).toBe("/races");
  const saved = entry("2027-03-01");
  expect(startGoals([saved], true).map((goal) => goal.done)).toEqual([true, false, false, true]);
  const files = [{ id: "1", kind: "paper" }] as ScheduleEntry["files"];
  const ready = entry("2027-03-01", {}, { runnerStatus: "registered", files });
  expect(startGoals([saved, ready], true).every((goal) => goal.done)).toBe(true);
});

test("a race is named with its distance only next to another distance of it", () => {
  const saturday = entry("2027-03-01", { id: "jrf", title: "JRF" });
  const sunday = entry("2027-03-01", { id: "jrf", title: "JRF" });
  expect(raceName(saturday, [saturday, entry("2027-04-01")])).toBe("JRF");
  expect(raceName(saturday, [saturday, sunday])).toBe("JRF 10K");
});

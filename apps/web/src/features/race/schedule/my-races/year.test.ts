import { expect, test } from "bun:test";
import type { ScheduleEntry } from "@runify/validation";
import { byMonth, deadlinesOf, defaultYear, feesOf, racePackOf, splitYear, yearsOf } from "./year";

const TODAY = "2026-12-19";
type Changes = Partial<Omit<ScheduleEntry, "edition" | "row">> & {
  edition?: Partial<ScheduleEntry["edition"]>;
  row?: Partial<ScheduleEntry["row"]>;
};
let count = 0;
function entry(startDate: string | null, { edition, row, ...rest }: Changes = {}) {
  const id = `e${++count}`;
  return {
    id,
    runnerStatus: "planned",
    createdAt: "2026-01-01T00:00:00.000Z",
    ...rest,
    row: {
      currency: "IDR",
      feeMin: null,
      feeMax: null,
      racePackStartsOn: null,
      racePackEndsOn: null,
      ...row,
    },
    edition: {
      id: `race-${id}`,
      startDate,
      endDate: null,
      expectedMonth: null,
      eventStatus: "scheduled",
      registrationClosesOn: null,
      racePackStartsOn: null,
      racePackEndsOn: null,
      phases: [],
      ...edition,
    },
  } as unknown as ScheduleEntry;
}

test("opens on this year while something is left, otherwise on the next year with races", () => {
  const past = entry("2026-12-18");
  const next = entry("2028-03-01");
  expect(defaultYear([past, entry("2026-12-19"), next], TODAY)).toBe(2026);
  expect(defaultYear([past, next], TODAY)).toBe(2028);
  expect(defaultYear([past], TODAY)).toBe(2026);
  expect(defaultYear([entry(null)], TODAY)).toBe(2026);
  expect(yearsOf([next, entry("2025-01-01"), entry(null)], TODAY)).toEqual([2025, 2026, 2028]);
});

test("splits a year into coming, done and not run", () => {
  const second = entry("2026-12-25");
  const first = entry("2026-12-18", { edition: { endDate: "2026-12-19" } });
  const ran = entry("2026-05-01", { runnerStatus: "completed" });
  const passed = entry("2026-06-01");
  const skipped = entry("2026-12-30", { runnerStatus: "skipped" });
  const cancelled = entry("2026-04-01", { edition: { eventStatus: "cancelled" } });
  const postponed = entry("2026-03-01", { edition: { eventStatus: "postponed" } });
  const all = [second, first, ran, passed, skipped, cancelled, postponed];
  const year = splitYear(all, 2026, TODAY);
  expect(year.coming).toEqual([postponed, first, second]);
  expect(year.done).toEqual([passed, ran]);
  expect(year.off).toEqual([cancelled, skipped]);
  expect(splitYear(all, 2027, TODAY).all).toEqual([]);
  expect(byMonth(year.coming).map(([month]) => month)).toEqual(["2026-03", "2026-12"]);
});

test("races without a date show from the current year on, by expected month", () => {
  const unknown = entry(null);
  const summer = entry(null, { edition: { expectedMonth: "2028-07" } });
  expect(splitYear([unknown, summer], 2027, TODAY).undated).toEqual([summer, unknown]);
  expect(splitYear([unknown, summer], 2025, TODAY).undated).toEqual([]);
});

test("adds up the lowest fees per currency, without skipped races", () => {
  expect(
    feesOf([
      entry("2026-01-01", { row: { feeMin: 100, feeMax: 300 } }),
      entry("2026-02-01", { row: { feeMax: 50 } }),
      entry("2026-03-01", { row: { feeMin: 9, currency: "EUR" } }),
      entry("2026-04-01", { row: { feeMin: 70 }, runnerStatus: "skipped" }),
      entry("2026-05-01"),
    ]),
  ).toEqual([
    { currency: "EUR", total: 9 },
    { currency: "IDR", total: 150 },
  ]);
});

test("race pack days of the distance win over those of the race", () => {
  const edition = { racePackStartsOn: "2027-01-01", racePackEndsOn: "2027-01-03" };
  expect(racePackOf(entry("2027-01-04", { edition }))).toEqual({
    start: "2027-01-01",
    end: "2027-01-03",
  });
  expect(
    racePackOf(entry("2027-01-04", { edition, row: { racePackStartsOn: "2027-01-02" } })),
  ).toEqual({ start: "2027-01-02", end: "2027-01-02" });
  expect(racePackOf(entry("2027-01-04"))).toBeNull();
});

test("closing dates cover running sales and registration of planned races only", () => {
  const phases = [
    { id: "a", name: "Early bird", opensOn: "2026-12-01", closesOn: "2026-12-22", prices: [] },
    { id: "b", name: "Regular", opensOn: "2026-12-23", closesOn: "2027-01-28", prices: [] },
  ];
  const edition = { phases, registrationClosesOn: "2027-01-28" };
  const planned = entry("2027-02-19", { edition });
  const entered = entry("2027-02-19", { edition, runnerStatus: "registered" });
  const other = { ...planned, id: "other distance" };
  const found = deadlinesOf([entered, planned, other], TODAY);
  expect(found.map((d) => [d.phase, d.closesOn])).toEqual([
    ["Early bird", "2026-12-22"],
    [null, "2027-01-28"],
  ]);
  expect(found.every((d) => d.entry === planned)).toBe(true);
});

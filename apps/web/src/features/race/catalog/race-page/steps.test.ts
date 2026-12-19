import { describe, expect, test } from "bun:test";
import type { CategoryRow, EditionDetail } from "@runify/validation";
import { calendarItems, openingMonth } from "./calendar-items";
import { raceSteps } from "./steps";

const row = (id: string, change: Partial<CategoryRow> = {}) =>
  ({
    id,
    name: id,
    currency: "IDR",
    startTime: null,
    racePackStartsOn: null,
    racePackEndsOn: null,
    ...change,
  }) as CategoryRow;
const race = {
  startDate: "2027-12-19",
  endDate: null,
  expectedMonth: null,
  eventStatus: "scheduled",
  registrationOpensOn: "2027-05-01",
  registrationClosesOn: "2027-11-30",
  racePackStartsOn: "2027-12-10",
  racePackEndsOn: "2027-12-14",
  phases: [
    {
      id: "early",
      name: "Early bird",
      opensOn: "2027-05-01",
      closesOn: "2027-05-31",
      prices: [
        { categoryRowId: "Half", fee: 400_000, quota: null },
        { categoryRowId: "10K", fee: 250_000, quota: null },
      ],
    },
    { id: "late", name: "Regular", opensOn: "2027-07-01", closesOn: "2027-11-30", prices: [] },
  ],
  rows: [
    row("10K", {
      startTime: "05:45",
      racePackStartsOn: "2027-12-12",
      racePackEndsOn: "2027-12-12",
    }),
    row("Half", { startTime: "05:00" }),
    row("5K", { startTime: "05:45" }),
  ],
} as unknown as EditionDetail;
const states = (today: string, change: Partial<EditionDetail> = {}) =>
  raceSteps({ ...race, ...change }, today).map((step) => `${step.id} ${step.state}`);

describe("raceSteps", () => {
  test("follows the date", () => {
    expect(states("2027-01-01")).toEqual(["registration coming", "pack coming", "race coming"]);
    expect(states("2027-05-31")).toEqual(["registration now", "pack coming", "race coming"]);
    expect(states("2027-06-15")[0]).toBe("registration coming");
    expect(states("2027-12-14")).toEqual(["registration done", "pack now", "race coming"]);
    expect(states("2027-12-19")).toEqual(["registration done", "pack done", "race now"]);
    expect(states("2027-12-20")[2]).toBe("race done");
  });
  test("a cancelled race has nothing going on", () => {
    expect(states("2027-05-10", { eventStatus: "cancelled" })[0]).toBe("registration coming");
  });
  test("phases carry their dates and price range", () => {
    const [registration] = raceSteps(race, "2027-06-15");
    expect(registration?.date).toBe("1 May to 30 November");
    expect(registration?.points).toEqual([
      { id: "early", title: "Early bird, Rp250K to Rp400K", text: "1 to 31 May", done: true },
      { id: "late", title: "Regular", text: "1 Jul to 30 Nov", done: false },
    ]);
  });
  test("distances with the same collection days share one line", () => {
    const pack = raceSteps(race, "2027-12-13")[1];
    expect(pack?.date).toBe("10 to 14 December");
    expect(pack?.points.map((p) => [p.title, p.text, p.done])).toEqual([
      ["10K", "12 Dec", true],
      ["Half, 5K", "10 to 14 Dec", false],
    ]);
    expect(pack?.points[0]?.days?.map((day) => day.on)).toEqual([false, false, true, false, false]);
  });
  test("no lines when every distance collects on the same days", () => {
    expect(raceSteps({ ...race, rows: [row("10K")] }, "2027-06-01")[1]?.points).toEqual([]);
  });
  test("start times in order", () => {
    expect(raceSteps(race, "2027-06-01")[2]?.points.map((p) => [p.title, p.text])).toEqual([
      ["Half", "05:00"],
      ["10K, 5K", "05:45"],
    ]);
  });
  test("without a date only the month, or nothing", () => {
    const bare = {
      ...race,
      startDate: null,
      registrationOpensOn: null,
      registrationClosesOn: null,
      racePackStartsOn: null,
      racePackEndsOn: null,
      phases: [],
      rows: [],
    };
    expect(raceSteps({ ...bare, expectedMonth: "2028-07" }, "2027-06-01")).toEqual([
      { id: "race", title: "Race day", date: "Around July 2028", state: "coming", points: [] },
    ]);
    expect(raceSteps(bare, "2027-06-01")).toEqual([]);
  });
});

test("the calendar opens on what comes next", () => {
  const items = calendarItems(race);
  expect(items.map((item) => item.label)).toEqual([
    "Early bird",
    "Regular",
    "10K pack",
    "Half, 5K pack",
    "Race day",
  ]);
  expect(openingMonth(items, "2027-01-04")).toBe("2027-05");
  expect(openingMonth(items, "2027-08-04")).toBe("2027-08");
  expect(openingMonth(items, "2029-01-01")).toBe("2027-12");
});

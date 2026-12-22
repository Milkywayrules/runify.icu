import { expect, test } from "bun:test";
import { monthWeeks, shiftMonth } from "./weeks";

const item = (id: string, start: string, end = start) => ({ id, start, end });

test("weeks start on Monday and hold every day once", () => {
  const weeks = monthWeeks("2027-12", []);
  expect(weeks[0]?.days.map((day) => day?.slice(8) ?? null)).toEqual([
    null,
    null,
    "01",
    "02",
    "03",
    "04",
    "05",
  ]);
  expect(weeks.flatMap((week) => week.days).filter(Boolean)).toHaveLength(31);
  expect(monthWeeks("2027-02", [])).toHaveLength(4);
});

test("bars that share a day get lanes of their own, and a free lane is used again", () => {
  const week = monthWeeks("2027-12", [
    item("10K pack", "2027-12-12", "2027-12-14"),
    item("5K pack", "2027-12-07", "2027-12-09"),
    item("half pack", "2027-12-08", "2027-12-14"),
    item("race", "2027-12-10"),
  ])[1];
  const lanes = Object.fromEntries(week?.bars.map((bar) => [bar.item.id, bar.lane]) ?? []);
  expect(lanes).toEqual({ "5K pack": 0, "half pack": 1, race: 0, "10K pack": 0 });
});

test("a bar goes on across weeks and months", () => {
  const sale = [item("sale", "2027-11-25", "2027-12-08")];
  const november = monthWeeks("2027-11", sale).flatMap((week) => week.bars);
  expect(november.map(({ from, to, starts, ends }) => [from, to, starts, ends])).toEqual([
    [4, 7, true, false],
    [1, 2, false, false],
  ]);
  const december = monthWeeks("2027-12", sale).flatMap((week) => week.bars);
  expect(december.map(({ from, to, starts, ends }) => [from, to, starts, ends])).toEqual([
    [3, 7, false, false],
    [1, 3, false, true],
  ]);
});

test("months move across the year", () => {
  expect(shiftMonth("2027-12", 1)).toBe("2028-01");
  expect(shiftMonth("2028-01", -1)).toBe("2027-12");
});

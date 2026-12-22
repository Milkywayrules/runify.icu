import { expect, test } from "bun:test";
import { formatFinishTime, formatSpan, parseFinishTime } from "./format";

test("reads the ways people write a finish time", () => {
  expect(parseFinishTime("1:02:45")).toBe(3765);
  expect(parseFinishTime("62:45")).toBe(3765);
  expect(parseFinishTime(" 1.02.45 ")).toBe(3765);
  expect(parseFinishTime("100:00:00")).toBe(360_000);
  for (const bad of [
    "",
    "abc",
    "62",
    "1:2:3",
    "1:62:45",
    "1:02:75",
    "0:00",
    "-1:02:45",
    "1:2:3:10",
  ])
    expect(parseFinishTime(bad)).toBeNull();
});

test("writes a finish time, and reads it back", () => {
  expect(formatFinishTime(3765)).toBe("1:02:45");
  expect(formatFinishTime(2730)).toBe("45:30");
  expect(formatFinishTime(36_005)).toBe("10:00:05");
  for (const seconds of [59, 600, 3599, 3600, 604_800])
    expect(parseFinishTime(formatFinishTime(seconds))).toBe(seconds);
});

test("writes a span without repeating itself", () => {
  expect(formatSpan("2027-12-19", "2027-12-19")).toBe("19 December 2027");
  expect(formatSpan("2027-12-10", "2027-12-14")).toBe("10 to 14 December 2027");
  expect(formatSpan("2027-11-30", "2027-12-02")).toBe("30 November to 2 December 2027");
  expect(formatSpan("2027-12-30", "2028-01-02")).toBe("30 December 2027 to 2 January 2028");
});

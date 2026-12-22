import { expect, test } from "bun:test";
import type { InboxItem } from "@runify/validation";
import dayjs from "dayjs";
import { byPeriod, shortTime } from "./days";

const NOW = dayjs("2027-01-10T09:00:00");
const at = (local: string) => dayjs(local).toISOString();
const item = (createdAt: string) => ({ id: createdAt, createdAt }) as InboxItem;

test("messages are grouped by calendar day, not by hours", () => {
  const [today, yesterday, sixDays, week] = [
    item(at("2027-01-10T00:01:00")),
    item(at("2027-01-09T23:59:00")),
    item(at("2027-01-04T08:00:00")),
    item(at("2027-01-03T23:00:00")),
  ] as [InboxItem, InboxItem, InboxItem, InboxItem];
  expect(byPeriod([today, yesterday, sixDays, week], NOW)).toEqual([
    { period: "Today", items: [today] },
    { period: "This week", items: [yesterday, sixDays] },
    { period: "Earlier", items: [week] },
  ]);
  expect(byPeriod([week], NOW).map((group) => group.period)).toEqual(["Earlier"]);
});

test("the time gets shorter the older a message is", () => {
  expect(shortTime(at("2027-01-10T08:05:00"), NOW)).toBe("08:05");
  expect(shortTime(at("2027-01-08T08:05:00"), NOW)).toBe("Fri");
  expect(shortTime(at("2027-01-01T08:05:00"), NOW)).toBe("1 Jan");
  expect(shortTime(at("2026-12-12T08:05:00"), NOW)).toBe("12 Dec 2026");
});

import type { InboxItem } from "@runify/validation";
import dayjs from "dayjs";

const PERIODS = ["Today", "This week", "Earlier"] as const;

const daysAgo = (at: string, now: dayjs.Dayjs) =>
  now.startOf("day").diff(dayjs(at).startOf("day"), "day");

/** Messages under "Today", "This week" and "Earlier", in the order given. */
export function byPeriod(items: InboxItem[], now = dayjs()) {
  const periodOf = (item: InboxItem) => {
    const days = daysAgo(item.createdAt, now);
    return days < 1 ? "Today" : days < 7 ? "This week" : "Earlier";
  };
  return PERIODS.map((period) => ({
    period,
    items: items.filter((item) => periodOf(item) === period),
  })).filter((group) => group.items.length > 0);
}

/** "14:05" today, "Mon" this week, "12 Dec" earlier, with the year when it is another one. */
export function shortTime(at: string, now = dayjs()) {
  const days = daysAgo(at, now);
  const time = dayjs(at);
  if (days < 1) return time.format("HH:mm");
  if (days < 7) return time.format("ddd");
  return time.format(time.isSame(now, "year") ? "D MMM" : "D MMM YYYY");
}

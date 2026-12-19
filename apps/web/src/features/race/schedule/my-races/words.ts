import type { ScheduleEntry, SeasonSummary } from "@runify/validation";
import dayjs from "dayjs";
import { formatDates } from "@/lib/format";
import { daysBetween, isOnCalendar } from "./year";

/** "Sun 24 Oct"; the year is added only when it is not the one given. */
export function whenOf({ edition }: ScheduleEntry, year?: number) {
  if (edition.startDate)
    return formatDates(edition.startDate, edition.endDate).replace(` ${year}`, "");
  if (edition.expectedMonth) return `Around ${dayjs(edition.expectedMonth).format("MMMM YYYY")}`;
  return "No date yet";
}

/** "62 days", or null when the date does not hold or has passed. */
export function countdownOf(entry: ScheduleEntry, today: string) {
  if (!entry.edition.startDate || !isOnCalendar(entry, today)) return null;
  const days = daysBetween(today, entry.edition.startDate);
  if (days < 0) return "Now";
  return days === 0 ? "Today" : days === 1 ? "Tomorrow" : `${days} days`;
}

export const dayIn = (days: number) =>
  days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;

type Clash = SeasonSummary["clashes"][number];
/** Null when one of the two is already settled, for example marked completed. */
export function clashText(clash: Clash, entries: ScheduleEntry[], today: string, year: number) {
  const [a, b] = clash.entryIds.map((id) => entries.find((entry) => entry.id === id));
  if (!a || !b || !isOnCalendar(a, today) || !isOnCalendar(b, today)) return null;
  if (a.edition.id === b.edition.id)
    return {
      first: a,
      title: `Two distances of ${a.edition.title}`,
      text: `You saved ${a.row.name} and ${b.row.name}. Keep the one you will run.`,
    };
  return {
    first: a,
    title:
      clash.kind === "overlap"
        ? "Two races on the same day"
        : `Only ${clash.gapDays === 1 ? "1 day" : `${clash.gapDays} days`} between two races`,
    text: `${a.edition.title} on ${whenOf(a, year)}, and ${b.edition.title} on ${whenOf(b, year)}.`,
  };
}

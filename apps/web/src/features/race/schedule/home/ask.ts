import type { ScheduleEntry, SeasonSummary } from "@runify/validation";
import { papersWait } from "../after-race";
import { clashText } from "../my-races/words";
import { daysBetween, firstDayOf, isOnCalendar, lastDayOf, stageOf } from "../my-races/year";

const CLOSING_DAYS = 7;
/** After this long without a finish time, Home stops asking. */
const FINISH_DAYS = 14;

export type Ask =
  | { kind: "closing"; entry: ScheduleEntry; days: number }
  | { kind: "finish"; entry: ScheduleEntry }
  | { kind: "papers"; entry: ScheduleEntry }
  | { kind: "clash"; entry: ScheduleEntry; title: string; text: string };

/** The one question on Home. A closing date cannot be made up for later, so it goes first. */
export function mostUrgent(
  entries: ScheduleEntry[],
  clashes: SeasonSummary["clashes"],
  today: string,
): Ask | null {
  const closing = entries
    .flatMap((entry) => {
      const closes = entry.edition.registrationClosesOn;
      if (entry.runnerStatus !== "planned" || !closes) return [];
      if (entry.edition.eventStatus !== "scheduled" || stageOf(entry, today) !== "coming")
        return [];
      const days = daysBetween(today, closes);
      return days >= 0 && days <= CLOSING_DAYS ? [{ kind: "closing" as const, entry, days }] : [];
    })
    .sort((a, b) => a.days - b.days);
  if (closing[0]) return closing[0];

  const finished = entries
    .filter((entry) => {
      const last = lastDayOf(entry);
      if (!last || last >= today || daysBetween(last, today) > FINISH_DAYS) return false;
      return (
        entry.finishSeconds === null &&
        entry.runnerStatus !== "dnf" &&
        stageOf(entry, today) === "done"
      );
    })
    .sort((a, b) => (lastDayOf(b) ?? "").localeCompare(lastDayOf(a) ?? ""));
  if (finished[0]) return { kind: "finish", entry: finished[0] };

  const papers = entries.find((entry) => papersWait(entry, today));
  if (papers) return { kind: "papers", entry: papers };

  for (const clash of clashes) {
    const text = clashText(clash, entries, today, Number(today.slice(0, 4)));
    if (text) return { kind: "clash", entry: text.first, title: text.title, text: text.text };
  }
  return null;
}

/** The race, with its distance when the runner saved more than one distance of it. */
export const raceName = ({ edition, row }: ScheduleEntry, entries: ScheduleEntry[]) =>
  entries.filter((other) => other.edition.id === edition.id).length > 1
    ? `${edition.title} ${row.name}`
    : edition.title;

/** Races for the cards on Home: those with a date first, then the rest, without cancelled ones. */
export function nextRaces(entries: ScheduleEntry[], today: string) {
  const coming = entries.filter(
    (entry) => stageOf(entry, today) === "coming" && entry.edition.eventStatus !== "cancelled",
  );
  const order = (entry: ScheduleEntry) =>
    isOnCalendar(entry, today)
      ? `0${firstDayOf(entry)}`
      : `1${entry.edition.expectedMonth ?? "9999"}`;
  return coming.sort((a, b) => order(a).localeCompare(order(b))).slice(0, 5);
}

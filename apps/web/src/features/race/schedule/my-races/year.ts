import { raceDaysOf, type ScheduleEntry } from "@runify/validation";
import dayjs from "dayjs";

/** Everything here is pure: pass `today` as a calendar date in Asia/Jakarta. */

export const daysBetween = (from: string, to: string) => dayjs(to).diff(dayjs(from), "day");

/** The days of this distance: its own race day, or every day of the race. */
export const daysOf = ({ edition, row }: ScheduleEntry) => raceDaysOf(edition, row);
export const firstDayOf = (entry: ScheduleEntry) => daysOf(entry)?.start ?? null;
export const lastDayOf = (entry: ScheduleEntry) => daysOf(entry)?.end ?? null;
export const yearOf = (entry: ScheduleEntry) => {
  const first = firstDayOf(entry);
  return first ? Number(first.slice(0, 4)) : null;
};

export type Stage = "coming" | "done" | "off";
/** `off` is a race the runner did not run. A postponed race keeps coming, whatever its old date. */
export function stageOf(entry: ScheduleEntry, today: string): Stage {
  if (entry.runnerStatus === "completed" || entry.runnerStatus === "dnf") return "done";
  if (entry.runnerStatus === "skipped") return "off";
  const last = lastDayOf(entry);
  if (!last || last >= today || entry.edition.eventStatus === "postponed") return "coming";
  return entry.edition.eventStatus === "cancelled" ? "off" : "done";
}

/** Coming, on a date that still holds. */
export const isOnCalendar = (entry: ScheduleEntry, today: string) =>
  firstDayOf(entry) !== null &&
  entry.edition.eventStatus === "scheduled" &&
  stageOf(entry, today) === "coming";

/** Years with races, and the current one. */
export function yearsOf(entries: ScheduleEntry[], today: string) {
  const years = new Set(entries.map(yearOf).filter((year) => year !== null));
  return [...years.add(Number(today.slice(0, 4)))].sort((a, b) => a - b);
}

/** The current year, or the next one with races once nothing is left this year. */
export function defaultYear(entries: ScheduleEntry[], today: string) {
  const current = Number(today.slice(0, 4));
  const coming = entries
    .filter((entry) => stageOf(entry, today) === "coming")
    .map(yearOf)
    .filter((year) => year !== null && year >= current) as number[];
  return coming.length > 0 ? Math.min(...coming) : current;
}

const byDate = (a: ScheduleEntry, b: ScheduleEntry) =>
  (firstDayOf(a) ?? "9999").localeCompare(firstDayOf(b) ?? "9999") ||
  (a.edition.expectedMonth ?? "9999").localeCompare(b.edition.expectedMonth ?? "9999") ||
  a.createdAt.localeCompare(b.createdAt);

export function splitYear(entries: ScheduleEntry[], year: number, today: string) {
  const inYear = entries.filter((entry) => yearOf(entry) === year).sort(byDate);
  const at = (stage: Stage) => inYear.filter((entry) => stageOf(entry, today) === stage);
  return {
    all: inYear,
    coming: at("coming"),
    done: at("done").reverse(),
    off: at("off"),
    /** They belong to no year, so they show from the current year on. */
    undated:
      year < Number(today.slice(0, 4))
        ? []
        : entries.filter((entry) => yearOf(entry) === null).sort(byDate),
  };
}

export function byMonth(entries: ScheduleEntry[]) {
  const months = new Map<string, ScheduleEntry[]>();
  for (const entry of entries) {
    const month = firstDayOf(entry)?.slice(0, 7) ?? "";
    months.set(month, [...(months.get(month) ?? []), entry]);
  }
  return [...months];
}

/** The lowest listed fee of every race planned, entered or run, per currency. */
export function feesOf(entries: ScheduleEntry[]) {
  const totals = new Map<string, number>();
  for (const { row, runnerStatus } of entries) {
    const fee = row.feeMin ?? row.feeMax;
    if (fee !== null && runnerStatus !== "skipped")
      totals.set(row.currency, (totals.get(row.currency) ?? 0) + fee);
  }
  return [...totals]
    .map(([currency, total]) => ({ currency, total }))
    .sort((a, b) => a.currency.localeCompare(b.currency));
}

/** Race pack days: those of the distance, or else those of the race. */
export function racePackOf({ row, edition }: ScheduleEntry) {
  const [start, end] = row.racePackStartsOn
    ? [row.racePackStartsOn, row.racePackEndsOn]
    : [edition.racePackStartsOn, edition.racePackEndsOn];
  return start ? { start, end: end ?? start } : null;
}

export interface Deadline {
  entry: ScheduleEntry;
  /** The sale phase that ends, or null when registration itself closes. */
  phase: string | null;
  closesOn: string;
}
/** Closing dates of races still planned, soonest first, once per race. */
export function deadlinesOf(entries: ScheduleEntry[], today: string): Deadline[] {
  const seen = new Set<string>();
  return entries
    .filter((entry) => {
      const { eventStatus } = entry.edition;
      return (
        entry.runnerStatus === "planned" &&
        eventStatus === "scheduled" &&
        stageOf(entry, today) === "coming" &&
        !seen.has(entry.edition.id) &&
        seen.add(entry.edition.id)
      );
    })
    .flatMap((entry) => {
      const { phases, registrationClosesOn: closes } = entry.edition;
      const ends: Deadline[] = phases.flatMap((phase) =>
        phase.closesOn && phase.closesOn !== closes && phase.opensOn <= today
          ? [{ entry, phase: phase.name, closesOn: phase.closesOn }]
          : [],
      );
      if (closes) ends.push({ entry, phase: null, closesOn: closes });
      return ends.filter((end) => end.closesOn >= today);
    })
    .sort((a, b) => a.closesOn.localeCompare(b.closesOn));
}

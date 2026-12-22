import {
  raceDaysOf,
  type ScheduleEntry,
  type SeasonSummary,
  TIGHT_GAP_DAYS,
} from "@runify/validation";
import { addDays, daysBetween } from "../../../lib/dates";

export const DEADLINE_WINDOW_DAYS = 30;
const PAID = new Set(["planned", "registered", "completed", "dnf"]);

const titleOf = (e: ScheduleEntry) => `${e.edition.title} – ${e.row.name}`;
const firstDayOf = (e: ScheduleEntry) => raceDaysOf(e.edition, e.row)?.start ?? null;
const lastDayOf = (e: ScheduleEntry) => raceDaysOf(e.edition, e.row)?.end ?? "";

/** One entry per race: a runner may run several distances of it, and that is never a clash. */
function onePerRace(entries: ScheduleEntry[]) {
  const races = new Map<string, ScheduleEntry>();
  const isAhead = (e: ScheduleEntry) =>
    e.runnerStatus === "planned" || e.runnerStatus === "registered";
  for (const e of entries) {
    const kept = races.get(e.edition.id);
    if (!kept || (!isAhead(kept) && isAhead(e))) races.set(e.edition.id, e);
  }
  return [...races.values()];
}

/** The season hub's numbers. Pure: pass `today` as a calendar date in Asia/Jakarta. */
export function computeSeasonSummary(all: ScheduleEntry[], today: string): SeasonSummary {
  const active = all.filter((e) => e.hubVisibility === "active");

  const upcoming = active
    .filter(
      (e) =>
        (firstDayOf(e) ?? "") >= today &&
        e.runnerStatus !== "skipped" &&
        e.edition.eventStatus === "scheduled",
    )
    .sort((a, b) => (firstDayOf(a) ?? "").localeCompare(firstDayOf(b) ?? ""));
  const first = upcoming[0];
  const firstDay = first && firstDayOf(first);
  const next = firstDay
    ? {
        entryId: first.id,
        title: titleOf(first),
        date: firstDay,
        daysUntil: daysBetween(today, firstDay),
      }
    : null;

  // Sorted by start, so after the adjacent pair only overlaps can still clash.
  const clashes: SeasonSummary["clashes"] = [];
  const races = onePerRace(upcoming);
  races.forEach((a, i) => {
    for (let j = i + 1; j < races.length; j++) {
      const b = races[j] as ScheduleEntry;
      const gapDays = daysBetween(lastDayOf(a), firstDayOf(b) ?? "");
      if (gapDays <= 0) clashes.push({ entryIds: [a.id, b.id], kind: "overlap", gapDays: 0 });
      else {
        if (j === i + 1 && gapDays < TIGHT_GAP_DAYS)
          clashes.push({ entryIds: [a.id, b.id], kind: "tight", gapDays });
        break;
      }
    }
  });

  const horizon = addDays(today, DEADLINE_WINDOW_DAYS);
  const deadlines = active
    .filter(
      (e) =>
        e.runnerStatus === "planned" &&
        e.edition.eventStatus !== "cancelled" &&
        e.edition.registrationClosesOn !== null &&
        e.edition.registrationClosesOn >= today &&
        e.edition.registrationClosesOn <= horizon,
    )
    .map((e) => ({
      entryId: e.id,
      title: titleOf(e),
      closesOn: e.edition.registrationClosesOn ?? "",
      daysUntil: daysBetween(today, e.edition.registrationClosesOn ?? ""),
    }))
    .sort((a, b) => a.closesOn.localeCompare(b.closesOn));

  const totals = new Map<string, number>();
  for (const e of active) {
    const price = e.row.feeMin ?? e.row.feeMax;
    if (price !== null && PAID.has(e.runnerStatus))
      totals.set(e.row.currency, (totals.get(e.row.currency) ?? 0) + price);
  }
  const fees = [...totals]
    .map(([currency, total]) => ({ currency, total }))
    .sort((a, b) => a.currency.localeCompare(b.currency));

  return { next, clashes, deadlines, fees };
}

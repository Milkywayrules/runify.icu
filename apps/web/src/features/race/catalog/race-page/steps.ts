import { type EditionDetail, ownRaceDay } from "@runify/validation";
import dayjs from "dayjs";
import type { TimelinePoint, TimelineStep } from "@/components/race-timeline";
import { moneyRange } from "@/lib/money";
import { jakartaToday } from "@/lib/today";
import { dateRange, raceDateText } from "../dates";
import { registrationNote } from "../registration";

export interface DaySpan {
  from: string;
  to: string;
}
export interface Step extends TimelineStep {
  points: TimelinePoint[];
}
type Race = Pick<
  EditionDetail,
  | "startDate"
  | "endDate"
  | "expectedMonth"
  | "registrationOpensOn"
  | "registrationClosesOn"
  | "racePackStartsOn"
  | "racePackEndsOn"
  | "phases"
  | "rows"
  | "eventStatus"
>;

export function stateOf(
  from: string | null,
  to: string | null,
  today: string,
): TimelineStep["state"] {
  if (to && to < today) return "done";
  if (from && from > today) return "coming";
  // Only one end is known: without an opening date nothing says it has started.
  return from ? "now" : "coming";
}

/** Names that share a value, in the order they first appear. */
function groupNames<T>(items: { name: string; value: T }[], key: (value: T) => string) {
  const groups = new Map<string, { names: string[]; value: T }>();
  for (const { name, value } of items) {
    const group = groups.get(key(value));
    if (group) group.names.push(name);
    else groups.set(key(value), { names: [name], value });
  }
  return [...groups.values()].map(({ names, value }) => ({ label: names.join(", "), value }));
}

/** Collection days per group of distances; empty when they all collect on the race's own days. */
export function packWindows(race: Race): { label: string; open: DaySpan }[] {
  if (!race.rows.some((row) => row.racePackStartsOn)) return [];
  const windows = race.rows.flatMap((row) => {
    const from = row.racePackStartsOn ?? race.racePackStartsOn;
    const to = row.racePackStartsOn
      ? (row.racePackEndsOn ?? row.racePackStartsOn)
      : (race.racePackEndsOn ?? race.racePackStartsOn);
    return from && to ? [{ name: row.name, value: { from, to } }] : [];
  });
  return groupNames(windows, (span) => `${span.from}/${span.to}`).map(({ label, value }) => ({
    label,
    open: value,
  }));
}

/** From the first to the last collection day over all distances. */
export function packSpan(race: Race): DaySpan | null {
  const spans = packWindows(race).map((window) => window.open);
  if (race.racePackStartsOn)
    spans.push({
      from: race.racePackStartsOn,
      to: race.racePackEndsOn ?? race.racePackStartsOn,
    });
  const from = spans.map((span) => span.from).sort()[0];
  const to = spans
    .map((span) => span.to)
    .sort()
    .at(-1);
  return from && to ? { from, to } : null;
}

/** Start of each distance: its own day on a race over several days, and its start time. */
export function startTimes(race: Pick<Race, "rows" | "startDate" | "endDate">) {
  const timed = race.rows
    .map((row) => {
      const day = ownRaceDay(race, row);
      return { row, day, sort: `${day ?? ""} ${row.startTime ?? "~"}` };
    })
    .filter(({ row, day }) => row.startTime || day)
    .sort((a, b) => a.sort.localeCompare(b.sort))
    .map(({ row, day }) => ({
      name: row.name,
      value: [day && dayjs(day).format("ddd D MMM"), row.startTime].filter(Boolean).join(", "),
    }));
  return groupNames(timed, (time) => time);
}

/** One block per collection day; left out when there are too many to tell apart. */
function dayBlocks(open: DaySpan, all: DaySpan) {
  const count = dayjs(all.to).diff(dayjs(all.from), "day") + 1;
  if (count > 14) return undefined;
  return Array.from({ length: count }, (_, i) => {
    const date = dayjs(all.from).add(i, "day").format("YYYY-MM-DD");
    return { date, on: date >= open.from && date <= open.to };
  });
}

/** Registration, race pack and race day, as far as they are known. */
export function raceSteps(race: Race, today = jakartaToday()): Step[] {
  const steps: Step[] = [];
  const year = race.startDate?.slice(0, 4);
  // Nothing is going on for a race that will not happen.
  const state = (from: string | null, to: string | null) => {
    const found = stateOf(from, to, today);
    return found === "now" && race.eventStatus === "cancelled" ? "coming" : found;
  };

  const { registrationOpensOn: opens, registrationClosesOn: closes } = race;
  const window = dateRange(opens, closes, year, "MMMM");
  if (window) {
    const sale = registrationNote(race, today)?.state;
    steps.push({
      id: "registration",
      title: "Registration",
      date: window,
      state: sale === "open" ? "now" : sale === "closed" ? "done" : "coming",
      points: [...race.phases]
        .sort((a, b) => a.opensOn.localeCompare(b.opensOn))
        .map((phase) => {
          const currency = race.rows[0]?.currency ?? "IDR";
          const price = moneyRange(
            phase.prices.map((p) => p.fee),
            currency,
          );
          return {
            id: phase.id,
            title: price ? `${phase.name}, ${price}` : phase.name,
            text: dateRange(phase.opensOn, phase.closesOn, year) as string,
            done: state(phase.opensOn, phase.closesOn) === "done",
          };
        }),
    });
  }

  const pack = packSpan(race);
  if (pack)
    steps.push({
      id: "pack",
      title: "Race pack",
      date: dateRange(pack.from, pack.to, year, "MMMM") as string,
      state: state(pack.from, pack.to),
      points: packWindows(race).map(({ label, open }) => ({
        id: label,
        title: label,
        text: dateRange(open.from, open.to, year) as string,
        done: open.to < today,
        days: dayBlocks(open, pack),
      })),
    });

  if (race.startDate || race.expectedMonth) {
    const raceState = race.startDate
      ? state(race.startDate, race.endDate ?? race.startDate)
      : "coming";
    steps.push({
      id: "race",
      title: race.eventStatus === "scheduled" ? "Race day" : `Race day, ${race.eventStatus}`,
      date:
        race.startDate && (!race.endDate || race.endDate === race.startDate)
          ? dayjs(race.startDate).format("dddd D MMMM")
          : (dateRange(race.startDate, race.endDate, year, "MMMM") ?? raceDateText(race)),
      state: raceState,
      points: startTimes(race).map(({ label, value }) => ({
        id: label,
        title: label,
        text: value,
        done: raceState === "done",
      })),
    });
  }
  return steps;
}

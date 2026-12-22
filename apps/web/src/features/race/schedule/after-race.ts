import { raceDaysOf, type ScheduleEntry } from "@runify/validation";
import dayjs from "dayjs";
import { formatDay } from "@/lib/format";

type Race = Pick<ScheduleEntry["edition"], "startDate" | "endDate" | "eventStatus">;

/** The race as one distance sees it: its own race day, or every day of the race. */
export function daysRace({ edition, row }: Pick<ScheduleEntry, "edition" | "row">): Race {
  const days = raceDaysOf(edition, row);
  return {
    eventStatus: edition.eventStatus,
    startDate: days?.start ?? null,
    endDate: days?.end ?? null,
  };
}

type Saved = { edition: Race; row?: Pick<ScheduleEntry["row"], "raceDate"> };
const raceOf = (entry: Saved): Race =>
  entry.row ? daysRace(entry as Pick<ScheduleEntry, "edition" | "row">) : entry.edition;

/** True from race day on. A cancelled or postponed race was not run. */
export const isRaceDayOrLater = (race: Race, today: string | null) =>
  today !== null &&
  race.eventStatus === "scheduled" &&
  race.startDate !== null &&
  race.startDate <= today;

/** True from the day after the last race day, when no new papers are taken. */
export function isOver(race: Race, today: string | null) {
  const lastDay = race.endDate ?? race.startDate;
  return race.eventStatus === "scheduled" && !!lastDay && !!today && lastDay < today;
}

/** The race is over and nobody has said yet what happens to its papers. */
export const papersWait = (
  entry: Pick<ScheduleEntry, "runnerStatus" | "keepFiles" | "files"> & Saved,
  today: string | null,
) =>
  isOver(raceOf(entry), today) &&
  entry.runnerStatus !== "skipped" &&
  !entry.keepFiles &&
  entry.files.some((file) => file.kind === "paper");

const DELETED_AFTER_DAYS = 30;

/** What happens to the papers, in one line. `kept` means no timer runs, so there is nothing to choose. */
export function papersFate(
  entry: Pick<ScheduleEntry, "runnerStatus" | "keepFiles"> & Saved,
  today: string,
): { text: string; kept: boolean } {
  const edition = raceOf(entry);
  const stay = "These files stay until you delete them.";
  if (entry.runnerStatus === "skipped" || edition.eventStatus === "cancelled")
    return { text: stay, kept: true };
  if (entry.keepFiles) return { text: stay, kept: false };
  const lastDay = edition.endDate ?? edition.startDate;
  if (!lastDay || lastDay >= today || edition.eventStatus !== "scheduled")
    return {
      text: "We delete these files about 30 days after the race. You get a message with the date first.",
      kept: false,
    };
  const day = dayjs(lastDay).add(DELETED_AFTER_DAYS, "day").format("YYYY-MM-DD");
  const when = day > today ? `around ${formatDay(day)}` : "soon";
  return {
    text: `The race is over. We delete these files ${when}. You get a message with the date first.`,
    kept: false,
  };
}

/** Puts the colons in while typing, because a number keypad has none: 20841 becomes 2:08:41. */
export function typeTime(text: string) {
  const digits = text.replace(/\D/g, "").slice(0, 7);
  return digits.replace(/\B(?=(\d{2}){1,2}$)/g, ":");
}

/** A pasted address often misses the first part. Empty becomes null. */
export function toAddress(text: string) {
  const address = text.trim();
  if (!address) return null;
  return /^[a-z][a-z\d+.-]*:/i.test(address) ? address : `https://${address}`;
}

/** Everything the stamp shows, for StampedBanner. Null without a finish time. */
export function stampOf({ finishSeconds, edition, row, picture }: ScheduleEntry) {
  const days = raceDaysOf(edition, row);
  if (finishSeconds === null || !days) return null;
  return {
    title: edition.title,
    finishTime: finishSeconds,
    distance: row.distanceMeters
      ? `${Number((row.distanceMeters / 1000).toFixed(1))} km`
      : row.name,
    date: days.start,
    sport: edition.sport,
    banner: edition.banner,
    picture,
  };
}

import { todayInJakarta } from "./dates";
import { AppError } from "./errors";

/** Finish time, certificate, medal and photos: nothing to keep before the race was run. */
export function assertFromRaceDay(startDate: string | null): asserts startDate is string {
  if (!startDate || startDate > todayInJakarta())
    throw new AppError("conflict", "You can add this from race day on");
}

/** Race papers: nothing to prepare once the race was run. A cancelled race may still need them. */
export function assertNotOver(race: {
  startDate: string | null;
  endDate: string | null;
  eventStatus: string;
}) {
  const lastDay = race.endDate ?? race.startDate;
  if (race.eventStatus === "scheduled" && lastDay && lastDay < todayInJakarta())
    throw new AppError("conflict", "The race is over, so it takes no new papers");
}

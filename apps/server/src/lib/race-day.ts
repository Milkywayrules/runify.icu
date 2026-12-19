import { todayInJakarta } from "./dates";
import { AppError } from "./errors";

/** Finish time, certificate, medal and photos: nothing to keep before the race was run. */
export function assertFromRaceDay(startDate: string | null): asserts startDate is string {
  if (!startDate || startDate > todayInJakarta())
    throw new AppError("conflict", "You can add this from race day on");
}

import type { EventStatus } from "@runify/validation";
import dayjs from "dayjs";
import { CLOSING_SOON_DAYS, daysUntil, todayInJakarta } from "./dates";

interface Window {
  registrationOpensOn: string | null;
  registrationClosesOn: string | null;
  eventStatus: EventStatus;
}

export const FLARE_TEXT = "light-dark(var(--mantine-color-flare-8), var(--mantine-color-flare-4))";

const show = (date: string) => dayjs(date).format("D MMM YYYY");

/** One plain sentence about registration, and whether it is time pressure. */
export function registrationNote(
  race: Window,
  today = todayInJakarta(),
): { text: string; soon: boolean } | null {
  const { registrationOpensOn: opens, registrationClosesOn: closes } = race;
  if (race.eventStatus === "cancelled") return null;
  if (closes && closes < today) return { text: "Registration closed", soon: false };
  if (closes) {
    const left = daysUntil(closes, today);
    if (left <= CLOSING_SOON_DAYS && !(opens && opens > today)) {
      const when = left === 0 ? "today" : left === 1 ? "tomorrow" : `in ${left} days`;
      return { text: `Registration closes ${when}, ${show(closes)}`, soon: true };
    }
  }
  if (opens && opens > today) return { text: `Registration opens ${show(opens)}`, soon: false };
  if (closes) return { text: `Registration closes ${show(closes)}`, soon: false };
  return null;
}

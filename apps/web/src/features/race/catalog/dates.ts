import dayjs from "dayjs";
import { jakartaToday } from "@/lib/today";

export const daysUntil = (date: string, today = jakartaToday()) =>
  dayjs(date).diff(dayjs(today), "day");

export const CLOSING_SOON_DAYS = 14;

/** 4 Jan; with the year when the date is too far away to guess it. */
export const nearDate = (date: string, today = jakartaToday()) =>
  dayjs(date).format(Math.abs(daysUntil(date, today)) > 300 ? "D MMM YYYY" : "D MMM");

/** 14 to 18 Feb. A year that is not `year` is written out. */
export function dateRange(
  from: string | null,
  to: string | null,
  year: string | undefined,
  month: "MMM" | "MMMM" = "MMM",
) {
  const show = (date: string) =>
    dayjs(date).format(date.slice(0, 4) === year ? `D ${month}` : `D ${month} YYYY`);
  if (!from) return to ? `Until ${show(to)}` : null;
  if (!to) return `From ${show(from)}`;
  if (from === to) return show(from);
  if (from.slice(0, 7) === to.slice(0, 7)) return `${dayjs(from).format("D")} to ${show(to)}`;
  if (from.slice(0, 4) === to.slice(0, 4))
    return `${dayjs(from).format(`D ${month}`)} to ${show(to)}`;
  return `${show(from)} to ${show(to)}`;
}

interface Dated {
  startDate: string | null;
  endDate: string | null;
  expectedMonth: string | null;
}
/** Sunday 19 December 2027, 15 to 16 August 2027, or Around July 2028. */
export function raceDateText(race: Dated, style: "long" | "short" = "long") {
  const month = style === "long" ? "MMMM" : "MMM";
  if (race.startDate) {
    if (race.endDate && race.endDate !== race.startDate)
      return dateRange(race.startDate, race.endDate, undefined, month) ?? "";
    return dayjs(race.startDate).format(`${style === "long" ? "dddd" : "ddd"} D ${month} YYYY`);
  }
  if (race.expectedMonth) return `Around ${dayjs(`${race.expectedMonth}-01`).format("MMMM YYYY")}`;
  return "No date yet";
}

import type { EventStatus, Leg, PublishStatus, RunnerStatus, Sport } from "@runify/validation";
import dayjs from "dayjs";

export const SPORT_LABELS: Record<Sport, string> = {
  running: "Running",
  trail_running: "Trail running",
  triathlon: "Triathlon",
  duathlon: "Duathlon",
  aquathlon: "Aquathlon",
  cycling: "Cycling",
  swimming: "Swimming",
};
export const RUNNER_STATUS_LABELS: Record<RunnerStatus, string> = {
  planned: "Planned",
  registered: "Registered",
  completed: "Completed",
  dnf: "Did not finish",
  skipped: "Skipped",
};
export const PUBLISH_LABELS: Record<PublishStatus, string> = {
  draft: "Draft",
  published: "Published",
  unpublished: "Unpublished",
};
export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  scheduled: "Scheduled",
  postponed: "Postponed",
  cancelled: "Cancelled",
};
export const DISCIPLINE_LABELS: Record<Leg["discipline"], string> = {
  swim: "Swim",
  bike: "Bike",
  run: "Run",
};

/** 750 m, 5 km, 42.195 km */
export const formatDistance = (meters: number) =>
  meters < 1000 ? `${meters} m` : `${Number((meters / 1000).toFixed(3))} km`;

/** Swim 750 m · Bike 20 km · Run 5 km */
export const formatLegs = (legs: Leg[]) =>
  legs
    .map((leg) => `${DISCIPLINE_LABELS[leg.discipline]} ${formatDistance(leg.distanceMeters)}`)
    .join(" · ");

/** Fees are whole currency units. */
export const formatMoney = (amount: number, currency: string) =>
  `${currency} ${amount.toLocaleString("en-US")}`;

export function formatFee(row: { feeMin: number | null; feeMax: number | null; currency: string }) {
  const { feeMin, feeMax, currency } = row;
  if (feeMin === null && feeMax === null) return null;
  if (feeMin === null) return `Up to ${formatMoney(feeMax as number, currency)}`;
  if (feeMax === null || feeMax === feeMin)
    return feeMin === 0 ? "Free" : formatMoney(feeMin, currency);
  return `${formatMoney(feeMin, currency)} to ${feeMax.toLocaleString("en-US")}`;
}

/** Sun 18 Apr 2027, or 17 to 18 Apr 2027 */
export function formatDates(start: string | null, end: string | null) {
  if (!start) return "Date TBA";
  const from = dayjs(start);
  if (!end || end === start) return from.format("ddd D MMM YYYY");
  const to = dayjs(end);
  const fromFormat = from.isSame(to, "month")
    ? "D"
    : from.isSame(to, "year")
      ? "D MMM"
      : "D MMM YYYY";
  return `${from.format(fromFormat)} to ${to.format("D MMM YYYY")}`;
}

export const formatPlace = (place: { city: string | null; province: string | null }) =>
  [place.city, place.province].filter(Boolean).join(", ") || null;

export const daysLabel = (days: number) =>
  days <= 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;

const two = (value: number) => String(value).padStart(2, "0");

/** 1:02:45, or 45:30 under an hour */
export function formatFinishTime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = two(seconds % 60);
  return hours > 0 ? `${hours}:${two(minutes)}:${rest}` : `${minutes}:${rest}`;
}

/** Reads 1:02:45, 62:45 and 1.02.45 as seconds. Null when it is not a time. */
export function parseFinishTime(text: string) {
  const match = text.trim().match(/^(?:(\d{1,3})[:.])?(\d{1,3})[:.](\d{2})$/);
  if (!match) return null;
  const [, hours, minutes, seconds] = match;
  if (Number(seconds) > 59 || (hours !== undefined && Number(minutes) > 59)) return null;
  return Number(hours ?? 0) * 3600 + Number(minutes) * 60 + Number(seconds) || null;
}

/** 19 December 2027 */
export const formatDay = (date: string) => dayjs(date).format("D MMMM YYYY");

/** 19 December 2027, 10 to 14 December 2027, or 30 November to 2 December 2027 */
export function formatSpan(start: string, end: string) {
  if (start === end) return formatDay(start);
  const [from, to] = [dayjs(start), dayjs(end)];
  if (!from.isSame(to, "year")) return `${formatDay(start)} to ${formatDay(end)}`;
  return `${from.format(from.isSame(to, "month") ? "D" : "D MMMM")} to ${formatDay(end)}`;
}

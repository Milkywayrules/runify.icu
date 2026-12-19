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

import dayjs from "dayjs";

/** Today as a calendar date in Asia/Jakarta, matching the server's idea of today. */
export const todayInJakarta = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

export const daysUntil = (date: string, today = todayInJakarta()) =>
  dayjs(date).diff(dayjs(today), "day");

export const CLOSING_SOON_DAYS = 14;

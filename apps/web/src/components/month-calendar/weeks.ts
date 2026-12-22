import dayjs from "dayjs";

export interface Span {
  id: string;
  /** YYYY-MM-DD, both included. */
  start: string;
  end: string;
}
export interface Bar<T> {
  item: T;
  /** Grid columns, 1 to 7, both included. */
  from: number;
  to: number;
  lane: number;
  /** False when the bar comes from the week before, or goes on in the next one. */
  starts: boolean;
  ends: boolean;
}
export interface Week<T> {
  /** Monday first; null outside the month. */
  days: (string | null)[];
  bars: Bar<T>[];
}

export const shiftMonth = (month: string, by: number) =>
  dayjs(`${month}-01`).add(by, "month").format("YYYY-MM");

/** The weeks of one month. Bars that share a day never share a lane. */
export function monthWeeks<T extends Span>(month: string, items: T[]): Week<T>[] {
  const first = dayjs(`${month}-01`);
  const lead = (first.day() + 6) % 7;
  const count = first.daysInMonth();
  const sorted = [...items].sort(
    (a, b) => a.start.localeCompare(b.start) || b.end.localeCompare(a.end),
  );
  const weeks: Week<T>[] = [];
  for (let monday = 1 - lead; monday <= count; monday += 7) {
    const days = Array.from({ length: 7 }, (_, i) => {
      const day = monday + i;
      return day < 1 || day > count ? null : `${month}-${String(day).padStart(2, "0")}`;
    });
    const inside = days.filter((day) => day !== null);
    const [open, close] = [inside[0] as string, inside.at(-1) as string];
    const lastOfLane: number[] = [];
    const bars: Bar<T>[] = [];
    for (const item of sorted) {
      if (item.start > close || item.end < open) continue;
      const starts = item.start >= open;
      const ends = item.end <= close;
      const from = starts ? days.indexOf(item.start) + 1 : days.indexOf(open) + 1;
      const to = ends ? days.indexOf(item.end) + 1 : days.indexOf(close) + 1;
      let lane = lastOfLane.findIndex((last) => last < from);
      if (lane < 0) lane = lastOfLane.length;
      lastOfLane[lane] = to;
      bars.push({ item, from, to, lane, starts, ends });
    }
    weeks.push({ days, bars });
  }
  return weeks;
}

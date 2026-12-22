import type { ScheduleEntry } from "@runify/validation";
import { raceDaysOf } from "@runify/validation";
import { addDays } from "../../../lib/dates";

const DEFAULT_DURATION_MIN = 120;
const encoder = new TextEncoder();

export const escapeText = (text: string) =>
  text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** RFC 5545 section 3.1: lines hold at most 75 octets; continuations start with one space. */
export function fold(line: string): string {
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > (parts.length === 0 ? 75 : 74)) {
      parts.push(current);
      [current, size] = ["", 0];
    }
    current += char;
    size += bytes;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

const compact = (date: string) => date.replaceAll("-", "");
const stamp = (d: Date) => `${d.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;

/** Offset of `zone` from UTC at `at`, in milliseconds. */
function offsetMs(zone: string, at: Date): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(at)
      .map((p) => [p.type, Number(p.value)]),
  ) as Record<string, number>;
  const local = Date.UTC(
    parts.year as number,
    (parts.month as number) - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return local - Math.floor(at.getTime() / 1000) * 1000;
}

/** Wall-clock `date` + `HH:mm` in `zone` as an instant. */
export function zonedToUtc(date: string, time: string, zone: string): Date {
  const wall = Date.parse(`${date}T${time}:00Z`);
  let guess = new Date(wall - offsetMs(zone, new Date(wall)));
  guess = new Date(wall - offsetMs(zone, guess)); // second pass lands correctly across DST changes
  return guess;
}

function eventLines(entry: ScheduleEntry, publicUrl: string, now: Date): string[] | null {
  const { edition, row } = entry;
  const days = raceDaysOf(edition, row);
  const start = days?.start;
  if (!days || !start || entry.runnerStatus === "skipped" || edition.eventStatus === "postponed")
    return null;

  const when: string[] = [];
  if (row.startTime) {
    const from = zonedToUtc(start, row.startTime, edition.timezone);
    const to = new Date(from.getTime() + (row.cutoffMinutes ?? DEFAULT_DURATION_MIN) * 60_000);
    when.push(`DTSTART:${stamp(from)}`, `DTEND:${stamp(to)}`);
  } else {
    when.push(
      `DTSTART;VALUE=DATE:${compact(start)}`,
      `DTEND;VALUE=DATE:${compact(addDays(days.end, 1))}`,
    );
  }
  const place = [edition.venue, edition.city].filter(Boolean).join(", ");
  return [
    "BEGIN:VEVENT",
    `UID:${entry.id}@runify.icu`,
    `DTSTAMP:${stamp(now)}`,
    ...when,
    `SUMMARY:${escapeText(`${edition.title} – ${row.name}`)}`,
    ...(place ? [`LOCATION:${escapeText(place)}`] : []),
    ...(entry.listed ? [`URL:${publicUrl}/races/${edition.slug}`] : []),
    ...(edition.eventStatus === "cancelled" ? ["STATUS:CANCELLED"] : []),
    "END:VEVENT",
  ];
}

/** Notes are runner-private and deliberately never read here. */
export function buildCalendar(
  entries: ScheduleEntry[],
  publicUrl: string,
  now = new Date(),
): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//runify.icu//My races//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:My races – runify.icu",
    ...entries.flatMap((e) => eventLines(e, publicUrl, now) ?? []),
    "END:VCALENDAR",
  ];
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

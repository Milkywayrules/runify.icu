import type { ScheduleEntry } from "@runify/validation";
import { useState } from "react";
import { type CalendarItem, MonthCalendar } from "@/components/month-calendar";
import type { EntriesProps } from "./entry-list";
import { daysOf, firstDayOf, racePackOf, stageOf } from "./year";

function itemsOf(entries: ScheduleEntry[], today: string, onOpen: EntriesProps["onOpen"]) {
  const items = new Map<string, CalendarItem>();
  for (const entry of entries) {
    const { edition, row } = entry;
    const days = daysOf(entry);
    if (!days || edition.eventStatus !== "scheduled") continue;
    const twice = entries.some((e) => e.id !== entry.id && e.edition.id === edition.id);
    const name = twice ? `${row.name}, ${edition.title}` : edition.title;
    const onSelect = () => onOpen(entry);
    items.set(entry.id, {
      id: entry.id,
      label: name,
      start: days.start,
      end: days.end,
      tone: "race",
      onSelect,
    });
    if (stageOf(entry, today) !== "coming") continue;
    const pack = racePackOf(entry);
    // Two distances of one race often share their days.
    if (pack) {
      const id = `pack ${edition.id} ${pack.start} ${pack.end}`;
      items.set(id, { id, label: `Pack, ${edition.title}`, ...pack, tone: "pack-1", onSelect });
    }
    const closes = edition.registrationClosesOn;
    if (closes && entry.runnerStatus === "planned") {
      const id = `closes ${edition.id}`;
      const label = `Closes, ${edition.title}`;
      items.set(id, { id, label, start: closes, end: closes, tone: "registration", onSelect });
    }
  }
  return [...items.values()];
}

export function EntryCalendar({ entries, today, year, onOpen }: EntriesProps) {
  const items = itemsOf(entries, today, onOpen);
  const [month, setMonth] = useState(() => {
    const current = today.slice(0, 7);
    if (current.startsWith(String(year))) return current;
    const first = entries.find((entry) => stageOf(entry, today) === "coming") ?? entries[0];
    return (first && firstDayOf(first))?.slice(0, 7) ?? `${year}-01`;
  });
  return (
    <MonthCalendar
      items={items}
      month={month}
      onMonthChange={setMonth}
      minMonth={`${year}-01`}
      maxMonth={`${year}-12`}
    />
  );
}

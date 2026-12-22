import type { EditionDetail } from "@runify/validation";
import type { CalendarItem } from "@/components/month-calendar";
import { packSpan, packWindows } from "./steps";

const PACKS = ["pack-1", "pack-2", "pack-3"] as const;

/** Everything with a date on one race, as bars. A window with one open end shows its known day. */
export function calendarItems(race: EditionDetail): CalendarItem[] {
  const items: CalendarItem[] = [];
  const { registrationOpensOn: opens, registrationClosesOn: closes } = race;
  if (race.phases.length > 0)
    for (const { id, name, opensOn, closesOn } of race.phases)
      items.push({
        id,
        label: closesOn ? name : `${name} opens`,
        start: opensOn,
        end: closesOn ?? opensOn,
        tone: "registration",
      });
  else if (opens || closes)
    items.push({
      id: "registration",
      label:
        opens && closes ? "Registration" : opens ? "Registration opens" : "Registration closes",
      start: (opens ?? closes) as string,
      end: (closes ?? opens) as string,
      tone: "registration",
    });

  const windows = packWindows(race);
  const all = packSpan(race);
  if (windows.length > 0)
    windows.forEach(({ label, open }, i) => {
      items.push({
        id: `pack-${label}`,
        label: `${label} pack`,
        start: open.from,
        end: open.to,
        tone: PACKS[i % PACKS.length] ?? "pack-1",
      });
    });
  else if (all)
    items.push({ id: "pack", label: "Race pack", start: all.from, end: all.to, tone: "pack-1" });

  if (race.startDate)
    items.push({
      id: "race",
      label: "Race day",
      start: race.startDate,
      end: race.endDate ?? race.startDate,
      tone: "race",
    });
  return items;
}

/** The month to open on: the next thing that happens, or the last one when all is over. */
export function openingMonth(items: CalendarItem[], today: string) {
  const next = items
    .filter((item) => item.end >= today)
    .sort((a, b) => a.start.localeCompare(b.start))[0];
  if (next) return (next.start > today ? next.start : today).slice(0, 7);
  const ends = items.map((item) => item.end).sort();
  return (ends.at(-1) ?? today).slice(0, 7);
}

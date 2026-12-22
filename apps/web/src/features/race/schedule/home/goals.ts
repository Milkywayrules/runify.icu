import type { ScheduleEntry } from "@runify/validation";
import type { Goal } from "@/features/guide";

/** What a new runner does first. Archived races count, so tidying up never undoes a step. */
export function startGoals(entries: ScheduleEntry[], hasCalendarLink: boolean): Goal[] {
  const [first] = entries;
  const race = first ? `/my-races?race=${first.id}` : "/races";
  return [
    { text: "Save your first race", done: entries.length > 0, href: "/races" },
    {
      text: "Say when you are registered",
      done: entries.some(({ runnerStatus }) => !["planned", "skipped"].includes(runnerStatus)),
      href: race,
    },
    {
      text: "Put a race paper with it",
      done: entries.some(({ files }) => files.some((file) => file.kind === "paper")),
      href: race,
    },
    { text: "Link your calendar", done: hasCalendarLink, href: "/my-races?calendar=1" },
  ];
}

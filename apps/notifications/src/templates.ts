import { type DomainEvent, EVENT_STATUS_FIELD, type FieldChange } from "@runify/events";

type Reminder = Extract<DomainEvent, { type: "schedule.race.reminder" }>["payload"];
type ReminderStage = Reminder["stage"];
type RacePack = Reminder["racePack"];

export interface Rendered {
  title: string;
  lines: string[];
  href: string | null;
}

const UNSET = "not set";
/** Savers always have the race on their hub; its public page may be gone. */
const HUB = "/my-races";

const describe = (c: FieldChange) =>
  c.field === "Description"
    ? "Description updated"
    : `${c.field}: ${c.before ?? UNSET} → ${c.after ?? UNSET}`;

const isCancelled = (changes: FieldChange[]) =>
  changes.some((c) => c.field === EVENT_STATUS_FIELD && c.after === "Cancelled");

const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

function racePackLine(pack: RacePack | null): string {
  if (!pack || (!pack.startsOn && !pack.venue))
    return "Check the organizer's page for race pack collection.";
  const when = pack.startsOn
    ? pack.endsOn && pack.endsOn !== pack.startsOn
      ? `${shortDate(pack.startsOn)} to ${shortDate(pack.endsOn)}`
      : shortDate(pack.startsOn)
    : null;
  const where = pack.venue ? `at ${pack.venue}` : null;
  return `Race pack collection: ${[when, where].filter(Boolean).join(" ")}.`;
}

const reminderLines = (stage: ReminderStage, pack: RacePack | null): string[] => {
  switch (stage) {
    case 30:
      return [
        "Your race is a month away. Every steady week from here counts.",
        "Keep showing up and enjoy the build.",
      ];
    case 14:
      return [
        "Two weeks to go. Keep the momentum going.",
        "Stay with the routine that got you this far.",
      ];
    case 7:
      return [
        "One week left. Stay focused, stay calm and enjoy the lead-up.",
        "The work is done. Trust it.",
      ];
    case 3:
      return [racePackLine(pack), "Lay out your gear and plan your transport to the start."];
  }
};

/** Pure: the same event always renders the same message. */
export function render(event: DomainEvent): Rendered {
  switch (event.type) {
    case "catalog.event_edition.updated": {
      const { editionTitle, changes } = event.payload;
      return {
        title: isCancelled(changes) ? `${editionTitle} is cancelled` : `${editionTitle} changed`,
        lines: changes.map(describe),
        href: HUB,
      };
    }
    case "catalog.category_row.updated": {
      const { editionTitle, rowName, changes } = event.payload;
      return {
        title: `${editionTitle} ${rowName} changed`,
        lines: changes.map(describe),
        href: HUB,
      };
    }
    case "schedule.race.reminder": {
      const { editionTitle, stage, daysUntil, racePack } = event.payload;
      return {
        title:
          daysUntil === 1 ? `1 day to ${editionTitle}` : `${daysUntil} days to ${editionTitle}`,
        lines: reminderLines(stage, racePack),
        href: HUB,
      };
    }
    case "race.suggestion.reviewed": {
      const { eventName, outcome, reviewNote, editionSlug } = event.payload;
      return {
        title:
          outcome === "accepted"
            ? `Your suggestion "${eventName}" was accepted`
            : `Your suggestion "${eventName}" was not added`,
        lines: reviewNote ? [`Review note: ${reviewNote}`] : [],
        href: editionSlug ? `/races/${editionSlug}` : "/suggest",
      };
    }
  }
}

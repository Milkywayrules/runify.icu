import { type DomainEvent, EVENT_STATUS_FIELD, type FieldChange } from "@runify/events";
import type { InboxTopic } from "@runify/validation";

type Reminder = Extract<DomainEvent, { type: "schedule.race.reminder" }>["payload"];
type ReminderStage = Reminder["stage"];
type AfterRace = Extract<DomainEvent, { type: "schedule.race.after" }>["payload"];
type RacePack = Reminder["racePack"];
type PackDays = NonNullable<Reminder["packDays"]>;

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

const daysText = ({ startsOn, endsOn }: { startsOn: string | null; endsOn: string | null }) =>
  !startsOn
    ? null
    : endsOn && endsOn !== startsOn
      ? `${shortDate(startsOn)} to ${shortDate(endsOn)}`
      : shortDate(startsOn);

/** "Race pack collection at Hall A: 5K on 13 Aug, 10K on 14 Aug." */
function packDaysLine(days: PackDays, venue: string | null): string {
  const each = days.map((d) => {
    const when = daysText(d);
    return when ? `${d.rowName} on ${when}` : `${d.rowName} not announced yet`;
  });
  return `Race pack collection${venue ? ` at ${venue}` : ""}: ${each.join(", ")}.`;
}

function racePackLine(pack: RacePack | null): string {
  if (!pack || (!pack.startsOn && !pack.venue))
    return "Check the organizer's page for race pack collection.";
  const when = daysText(pack);
  const where = pack.venue ? `at ${pack.venue}` : null;
  return `Race pack collection: ${[when, where].filter(Boolean).join(" ")}.`;
}

const reminderLines = (stage: ReminderStage, pack: RacePack | null, days?: PackDays): string[] => {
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
      return [
        days?.length ? packDaysLine(days, pack?.venue ?? null) : racePackLine(pack),
        "Lay out your gear and plan your transport to the start.",
      ];
  }
};

const MISSING: Record<AfterRace["missing"][number], string> = {
  finish_time: "your finish time",
  certificate: "your certificate",
  photos: "your photos",
  medal: "your medal",
};
const list = (words: string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : (words[0] ?? "");
const papers = (count: number) => (count === 1 ? "1 race paper" : `${count} race papers`);

function afterRaceLines({ step, missing, fileCount, deletesOn }: AfterRace): string[] {
  if (step === "deleted")
    return [`We deleted ${papers(fileCount)}, as we told you. Your memories stay with you.`];
  return [
    ...(missing.length > 0
      ? [`Add ${list(missing.map((m) => MISSING[m]))} while it is fresh.`]
      : []),
    ...(fileCount > 0 && deletesOn
      ? [
          `We will delete ${papers(fileCount)} on ${shortDate(deletesOn)}. Want to keep them? Choose "Keep my files" on the race.`,
        ]
      : []),
  ];
}

const TOPICS: Record<DomainEvent["type"], InboxTopic> = {
  "catalog.event_edition.updated": "race_changed",
  "catalog.category_row.updated": "race_changed",
  "schedule.race.reminder": "reminder",
  "schedule.registration.alert": "registration",
  "catalog.notice.posted": "news",
  "schedule.race.after": "memories",
  "race.report.closed": "answer",
  "race.suggestion.reviewed": "answer",
};
const CANCELLED = " is cancelled";

/** Read from a stored message, which keeps its event type but not the event. */
export function topicOf(type: string, title: string): InboxTopic | null {
  if (type === "catalog.event_edition.updated" && title.endsWith(CANCELLED))
    return "race_cancelled";
  return TOPICS[type as DomainEvent["type"]] ?? null;
}

/** Pure: the same event always renders the same message. */
export function render(event: DomainEvent): Rendered {
  switch (event.type) {
    case "catalog.event_edition.updated": {
      const { editionTitle, changes } = event.payload;
      return {
        title: isCancelled(changes) ? `${editionTitle}${CANCELLED}` : `${editionTitle} changed`,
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
      const { editionTitle, stage, daysUntil, racePack, packDays } = event.payload;
      return {
        title:
          daysUntil === 1 ? `1 day to ${editionTitle}` : `${daysUntil} days to ${editionTitle}`,
        lines: reminderLines(stage, racePack, packDays),
        href: HUB,
      };
    }
    case "schedule.registration.alert": {
      const { editionTitle, editionSlug, phaseName, moment, date } = event.payload;
      const what = phaseName ? `${phaseName} for ${editionTitle}` : `${editionTitle} registration`;
      const when = {
        opens_tomorrow: "opens tomorrow",
        opens_today: "opens today",
        closes_soon: "closes soon",
      };
      return {
        title: `${what} ${when[moment]}`,
        lines: [
          moment === "closes_soon"
            ? `The last day is ${shortDate(date)}.`
            : `It opens on ${shortDate(date)}. Check the exact hour with the organizer.`,
        ],
        href: `/races/${editionSlug}`,
      };
    }
    case "catalog.notice.posted": {
      const { editionTitle, editionSlug, text } = event.payload;
      return { title: `News about ${editionTitle}`, lines: [text], href: `/races/${editionSlug}` };
    }
    case "schedule.race.after": {
      const { editionTitle, rowName, entryId, step } = event.payload;
      const race = rowName ? `${editionTitle} ${rowName}` : editionTitle;
      const title = {
        ask: `How was ${race}?`,
        remind: `Your ${race} memories`,
        deleted: `${race}: race papers deleted`,
      }[step];
      return { title, lines: afterRaceLines(event.payload), href: `${HUB}?race=${entryId}` };
    }
    case "race.report.closed": {
      const { editionTitle, editionSlug, outcome, note } = event.payload;
      return {
        title:
          outcome === "fixed"
            ? `Fixed: ${editionTitle}. Thank you for telling us`
            : `We checked ${editionTitle} and kept it as it is`,
        lines: note ? [note] : [],
        href: editionSlug ? `/races/${editionSlug}` : null,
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

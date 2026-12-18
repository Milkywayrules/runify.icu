import { type DomainEvent, EVENT_STATUS_FIELD, type FieldChange } from "@runify/events";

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

import type { DomainEvent, FieldChange } from "@runify/events";

export interface Rendered {
  title: string;
  lines: string[];
  href: string | null;
}

const UNSET = "not set";
const CODE_STYLE_FIELD = /^[a-z]/;

const label = (field: string) => {
  const text = field
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .trim()
    .toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const describe = (c: FieldChange) =>
  `${CODE_STYLE_FIELD.test(c.field) ? label(c.field) : c.field}: ${c.before ?? UNSET} → ${c.after ?? UNSET}`;

const isCancelled = (changes: FieldChange[]) =>
  changes.some((c) => c.field.toLowerCase() === "status" && c.after?.toLowerCase() === "cancelled");

/** Pure: the same event always renders the same message. */
export function render(event: DomainEvent): Rendered {
  switch (event.type) {
    case "catalog.event_edition.updated": {
      const { editionTitle, editionSlug, changes } = event.payload;
      return {
        title: isCancelled(changes) ? `${editionTitle} is cancelled` : `${editionTitle} changed`,
        lines: changes.map(describe),
        href: `/races/${editionSlug}`,
      };
    }
    case "catalog.category_row.updated": {
      const { editionTitle, editionSlug, rowName, changes } = event.payload;
      return {
        title: isCancelled(changes)
          ? `${editionTitle} ${rowName} is cancelled`
          : `${editionTitle} ${rowName} changed`,
        lines: changes.map(describe),
        href: `/races/${editionSlug}`,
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

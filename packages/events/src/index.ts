import { z } from "zod";

/** Event contract shared by apps/server (publisher) and apps/notifications (consumer). */
export const FieldChange = z.object({
  field: z.string(),
  before: z.string().nullable(),
  after: z.string().nullable(),
});
export type FieldChange = z.infer<typeof FieldChange>;

const envelope = <T extends string, P extends z.ZodType>(type: T, payload: P) =>
  z.object({
    eventId: z.uuid(),
    type: z.literal(type),
    version: z.literal(1),
    occurredAt: z.iso.datetime(),
    actorUserId: z.uuid(),
    affectedUserIds: z.array(z.uuid()).min(1),
    payload,
  });

export const CategoryRowUpdated = envelope(
  "catalog.category_row.updated",
  z.object({
    categoryRowId: z.uuid(),
    editionId: z.uuid(),
    editionTitle: z.string(),
    editionSlug: z.string(),
    rowName: z.string(),
    changes: z.array(FieldChange).min(1),
  }),
);
export const EventEditionUpdated = envelope(
  "catalog.event_edition.updated",
  z.object({
    editionId: z.uuid(),
    editionTitle: z.string(),
    editionSlug: z.string(),
    changes: z.array(FieldChange).min(1),
  }),
);
export const SuggestionReviewed = envelope(
  "race.suggestion.reviewed",
  z.object({
    suggestionId: z.uuid(),
    eventName: z.string(),
    outcome: z.enum(["accepted", "rejected"]),
    reviewNote: z.string().nullable(),
    editionSlug: z.string().nullable(),
  }),
);

export const REMINDER_STAGES = [30, 14, 7, 3] as const;
export const RaceReminder = envelope(
  "schedule.race.reminder",
  z.object({
    editionId: z.uuid(),
    editionTitle: z.string(),
    stage: z.union([z.literal(30), z.literal(14), z.literal(7), z.literal(3)]),
    daysUntil: z.number().int().min(0),
    startDate: z.iso.date(),
    racePack: z
      .object({
        startsOn: z.iso.date().nullable(),
        endsOn: z.iso.date().nullable(),
        venue: z.string().nullable(),
      })
      .nullable(),
  }),
);

export const DomainEvent = z.discriminatedUnion("type", [
  CategoryRowUpdated,
  EventEditionUpdated,
  RaceReminder,
  SuggestionReviewed,
]);
export type DomainEvent = z.infer<typeof DomainEvent>;
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export type NewDomainEvent = DistributiveOmit<DomainEvent, "eventId" | "version" | "occurredAt">;

/** Label the publisher uses and the consumer looks for to headline a cancellation. */
export const EVENT_STATUS_FIELD = "Event status";

export const INGEST_PATH = "/internal/events";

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
    /** Only when the runner saved distances that collect on different days. */
    packDays: z
      .array(
        z.object({
          rowName: z.string(),
          startsOn: z.iso.date().nullable(),
          endsOn: z.iso.date().nullable(),
        }),
      )
      .optional(),
  }),
);

export const REGISTRATION_MOMENTS = ["opens_tomorrow", "opens_today", "closes_soon"] as const;
export const RegistrationAlert = envelope(
  "schedule.registration.alert",
  z.object({
    editionId: z.uuid(),
    editionTitle: z.string(),
    editionSlug: z.string(),
    /** Null when the race has one registration window and no named phases. */
    phaseName: z.string().nullable(),
    moment: z.enum(REGISTRATION_MOMENTS),
    /** The day it opens or closes. */
    date: z.iso.date(),
  }),
);

export const NoticePosted = envelope(
  "catalog.notice.posted",
  z.object({
    noticeId: z.uuid(),
    editionId: z.uuid(),
    editionTitle: z.string(),
    editionSlug: z.string(),
    text: z.string(),
  }),
);

export const AFTER_RACE_STEPS = ["ask", "remind", "deleted"] as const;
/** What a runner may still want to add once the race is over. */
export const AFTER_RACE_MISSING = ["finish_time", "certificate", "photos", "medal"] as const;
export const AfterRace = envelope(
  "schedule.race.after",
  z.object({
    entryId: z.uuid(),
    editionTitle: z.string(),
    /** Only when the runner saved more than one distance of this race. */
    rowName: z.string().optional(),
    step: z.enum(AFTER_RACE_STEPS),
    missing: z.array(z.enum(AFTER_RACE_MISSING)),
    /** Race papers that will be deleted, or were. */
    fileCount: z.number().int().min(0),
    /** Null when nothing will be deleted. */
    deletesOn: z.iso.date().nullable(),
  }),
);

export const ReportClosed = envelope(
  "race.report.closed",
  z.object({
    reportId: z.uuid(),
    editionTitle: z.string(),
    editionSlug: z.string().nullable(),
    outcome: z.enum(["fixed", "not_a_mistake"]),
    note: z.string().nullable(),
  }),
);

export const DomainEvent = z.discriminatedUnion("type", [
  CategoryRowUpdated,
  EventEditionUpdated,
  RaceReminder,
  RegistrationAlert,
  NoticePosted,
  AfterRace,
  ReportClosed,
  SuggestionReviewed,
]);
export type DomainEvent = z.infer<typeof DomainEvent>;
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export type NewDomainEvent = DistributiveOmit<DomainEvent, "eventId" | "version" | "occurredAt">;

/** Label the publisher uses and the consumer looks for to headline a cancellation. */
export const EVENT_STATUS_FIELD = "Event status";

export const INGEST_PATH = "/internal/events";

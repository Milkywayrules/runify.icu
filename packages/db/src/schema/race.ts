import {
  EVENT_STATUSES,
  HUB_VISIBILITIES,
  type Leg,
  PRIORITIES,
  PUBLISH_STATUSES,
  RACE_PACK_PROXIES,
  type RaceLink,
  RUNNER_STATUSES,
  SPORTS,
  WORKFLOW_STATUSES,
} from "@runify/validation";
import {
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { audit, id, softDelete, timestamptz } from "./columns";

export const sport = pgEnum("sport", SPORTS);
export const publishStatus = pgEnum("publish_status", PUBLISH_STATUSES);
export const eventStatus = pgEnum("event_status", EVENT_STATUSES);
export const racePackProxy = pgEnum("race_pack_proxy", RACE_PACK_PROXIES);
export const workflowStatus = pgEnum("workflow_status", WORKFLOW_STATUSES);
export const hubVisibility = pgEnum("hub_visibility", HUB_VISIBILITIES);
export const runnerStatus = pgEnum("runner_status", RUNNER_STATUSES);
export const racePriority = pgEnum("race_priority", PRIORITIES);

export const eventEdition = pgTable(
  "event_edition",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    sport: sport("sport").notNull(),
    startDate: date("start_date"),
    endDate: date("end_date"),
    timezone: text("timezone").notNull().default("Asia/Jakarta"),
    venue: text("venue"),
    city: text("city"),
    province: text("province"),
    country: text("country").notNull().default("ID"),
    organizerName: text("organizer_name"),
    description: text("description"),
    registrationOpensOn: date("registration_opens_on"),
    registrationClosesOn: date("registration_closes_on"),
    racePackStartsOn: date("race_pack_starts_on"),
    racePackEndsOn: date("race_pack_ends_on"),
    racePackVenue: text("race_pack_venue"),
    racePackProxy: racePackProxy("race_pack_proxy"),
    racePackInfo: text("race_pack_info"),
    links: jsonb("links").$type<RaceLink[]>().notNull().default([]),
    eventStatus: eventStatus("event_status").notNull().default("scheduled"),
    publishStatus: publishStatus("publish_status").notNull().default("draft"),
    ...softDelete,
    ...audit,
  },
  (t) => [index("event_edition_public_idx").on(t.publishStatus, t.startDate)],
);

export const categoryRow = pgTable(
  "category_row",
  {
    id: id(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => eventEdition.id),
    name: text("name").notNull(),
    distanceMeters: integer("distance_meters"),
    legs: jsonb("legs").$type<Leg[]>().notNull().default([]),
    feeMin: integer("fee_min"),
    feeMax: integer("fee_max"),
    currency: text("currency").notNull().default("IDR"),
    startTime: text("start_time"),
    cutoffMinutes: integer("cutoff_minutes"),
    description: text("description"),
    benefits: jsonb("benefits").$type<string[]>().notNull().default([]),
    links: jsonb("links").$type<RaceLink[]>().notNull().default([]),
    publishStatus: publishStatus("publish_status").notNull().default("draft"),
    ...softDelete,
    ...audit,
  },
  (t) => [index("category_row_edition_idx").on(t.editionId)],
);

export const scheduleEntry = pgTable(
  "schedule_entry",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    categoryRowId: uuid("category_row_id")
      .notNull()
      .references(() => categoryRow.id),
    runnerStatus: runnerStatus("runner_status").notNull().default("planned"),
    priority: racePriority("priority"),
    notes: text("notes"),
    hubVisibility: hubVisibility("hub_visibility").notNull().default("active"),
    ...audit,
  },
  (t) => [
    uniqueIndex("schedule_entry_user_row_uq").on(t.userId, t.categoryRowId),
    index("schedule_entry_row_idx").on(t.categoryRowId, t.hubVisibility),
  ],
);

/** One row per reminder sent; the unique key makes a second run or a second process a no-op. */
export const raceReminder = pgTable(
  "race_reminder",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => eventEdition.id),
    stage: integer("stage").notNull(),
    startDate: date("start_date").notNull(),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("race_reminder_uq").on(t.userId, t.editionId, t.stage, t.startDate),
    index("race_reminder_edition_idx").on(t.editionId),
  ],
);

export const calendarFeed = pgTable("calendar_feed", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  ...audit,
});

export const raceSuggestion = pgTable(
  "race_suggestion",
  {
    id: id(),
    eventName: text("event_name").notNull(),
    link: text("link").notNull(),
    sport: sport("sport"),
    city: text("city"),
    dateText: text("date_text"),
    note: text("note"),
    workflowStatus: workflowStatus("workflow_status").notNull().default("submitted"),
    reviewNote: text("review_note"),
    editionId: uuid("edition_id").references(() => eventEdition.id),
    suggestedBy: uuid("suggested_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ...audit,
  },
  (t) => [
    index("race_suggestion_queue_idx").on(t.workflowStatus, t.createdAt),
    index("race_suggestion_by_idx").on(t.suggestedBy),
  ],
);

import {
  type Banner,
  EVENT_STATUSES,
  FILE_KINDS,
  HUB_VISIBILITIES,
  type Leg,
  type Phase,
  PRIORITIES,
  PUBLISH_STATUSES,
  RACE_PACK_PROXIES,
  RACE_PHOTO_KINDS,
  type RaceLink,
  REPORT_STATUSES,
  RUNNER_STATUSES,
  SPORTS,
  WORKFLOW_STATUSES,
} from "@runify/validation";
import { sql } from "drizzle-orm";
import {
  boolean,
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
export const reportStatus = pgEnum("report_status", REPORT_STATUSES);
export const fileKind = pgEnum("file_kind", FILE_KINDS);
export const racePhotoKind = pgEnum("race_photo_kind", RACE_PHOTO_KINDS);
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
    expectedMonth: text("expected_month"),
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
    phases: jsonb("phases").$type<Phase[]>().notNull().default([]),
    banner: jsonb("banner").$type<Banner>(),
    mapEmbedUrl: text("map_embed_url"),
    links: jsonb("links").$type<RaceLink[]>().notNull().default([]),
    sourceUrl: text("source_url"),
    checkedAt: timestamptz("checked_at"),
    checkedBy: uuid("checked_by"),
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
    /** For a race over several days: the one day this distance is run. */
    raceDate: date("race_date"),
    startTime: text("start_time"),
    cutoffMinutes: integer("cutoff_minutes"),
    description: text("description"),
    racePackStartsOn: date("race_pack_starts_on"),
    racePackEndsOn: date("race_pack_ends_on"),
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
    finishSeconds: integer("finish_seconds"),
    story: text("story"),
    resultsUrl: text("results_url"),
    photosUrl: text("photos_url"),
    keepFiles: boolean("keep_files").notNull().default(false),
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

/** One row per registration alert sent, like `race_reminder`. `phase_key` is the phase id or "all". */
export const registrationAlert = pgTable(
  "registration_alert",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => eventEdition.id),
    phaseKey: text("phase_key").notNull(),
    moment: text("moment").notNull(),
    date: date("date").notNull(),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("registration_alert_uq").on(t.userId, t.editionId, t.phaseKey, t.moment, t.date),
    index("registration_alert_edition_idx").on(t.editionId),
  ],
);

/** What runify already did for an entry after its race: ask, remind, delete. */
export const afterRaceStep = pgTable(
  "after_race_step",
  {
    entryId: uuid("entry_id")
      .notNull()
      .references(() => scheduleEntry.id, { onDelete: "cascade" }),
    step: text("step", { enum: ["ask", "remind", "deleted"] }).notNull(),
    /** Jakarta calendar date on which it was done. */
    doneOn: date("done_on").notNull(),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("after_race_step_uq").on(t.entryId, t.step)],
);

export const entryFile = pgTable(
  "entry_file",
  {
    id: id(),
    entryId: uuid("entry_id")
      .notNull()
      .references(() => scheduleEntry.id),
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: fileKind("kind").notNull(),
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    size: integer("size").notNull(),
    storageKey: text("storage_key").notNull(),
    ...audit,
  },
  (t) => [index("entry_file_entry_idx").on(t.entryId), index("entry_file_user_idx").on(t.userId)],
);

export const racePhoto = pgTable(
  "race_photo",
  {
    id: id(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => eventEdition.id),
    kind: racePhotoKind("kind").notNull(),
    source: text("source").notNull(),
    contentType: text("content_type").notNull(),
    size: integer("size").notNull(),
    storageKey: text("storage_key").notNull(),
    ...audit,
  },
  (t) => [
    index("race_photo_edition_idx").on(t.editionId),
    uniqueIndex("race_photo_picture_uq").on(t.editionId).where(sql`${t.kind} = 'picture'`),
  ],
);

/**
 * Files to remove from storage once `due_at` has passed. A key waits here before its upload starts
 * and leaves when its row is saved, so a crash can never leave a file nobody knows about.
 */
export const storageCleanup = pgTable(
  "storage_cleanup",
  {
    storageKey: text("storage_key").primaryKey(),
    dueAt: timestamptz("due_at").notNull(),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (t) => [index("storage_cleanup_due_idx").on(t.dueAt)],
);

export const raceNotice = pgTable(
  "race_notice",
  {
    id: id(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => eventEdition.id),
    text: text("text").notNull(),
    ...softDelete,
    ...audit,
  },
  (t) => [index("race_notice_edition_idx").on(t.editionId, t.createdAt)],
);

export const raceReport = pgTable(
  "race_report",
  {
    id: id(),
    editionId: uuid("edition_id")
      .notNull()
      .references(() => eventEdition.id),
    reportedBy: uuid("reported_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    text: text("text").notNull(),
    status: reportStatus("status").notNull().default("open"),
    note: text("note"),
    ...audit,
  },
  (t) => [index("race_report_queue_idx").on(t.status, t.createdAt)],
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

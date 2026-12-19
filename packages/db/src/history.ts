import { index, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { v7 as uuidv7 } from "uuid";
import { timestamptz } from "./schema/columns";

export const AUDIT_SOURCES = ["app", "import", "system"] as const;
export const AUDIT_ACTIONS = [
  "created",
  "updated",
  "published",
  "unpublished",
  "deleted",
  "reviewed",
] as const;
export const AUDIT_ENTITIES = [
  "event_edition",
  "category_row",
  "race_photo",
  "race_notice",
  "race_report",
  "race_suggestion",
  "user_role",
  "platform_setting",
] as const;

/**
 * AD-13: append-only. A trigger in the migration refuses update and delete. Not part of the main
 * export on purpose: only the server's history module may import this file.
 */
export const auditTrail = pgTable(
  "audit_trail",
  {
    id: uuid("id").primaryKey().$defaultFn(uuidv7),
    at: timestamptz("at").notNull().defaultNow(),
    actorId: uuid("actor_id").notNull(),
    source: text("source", { enum: AUDIT_SOURCES }).notNull(),
    action: text("action", { enum: AUDIT_ACTIONS }).notNull(),
    entityType: text("entity_type", { enum: AUDIT_ENTITIES }).notNull(),
    /** A uuid, or the key of a platform switch. */
    entityId: text("entity_id").notNull(),
    parentId: text("parent_id"),
    changes: jsonb("changes")
      .$type<Record<string, { before: unknown; after: unknown }>>()
      .notNull(),
  },
  (t) => [
    index("audit_trail_entity_idx").on(t.entityType, t.entityId, t.at),
    index("audit_trail_parent_idx").on(t.parentId, t.at),
    index("audit_trail_actor_idx").on(t.actorId, t.at),
  ],
);

import { index, jsonb, pgSchema, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { v7 as uuidv7 } from "uuid";

export const notify = pgSchema("notify");

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

/** One row per (event, user). External ids only; no FKs to domain tables (AD-4). */
export const inboxItem = notify.table(
  "inbox_item",
  {
    id: uuid("id").primaryKey().$defaultFn(uuidv7),
    eventId: uuid("event_id").notNull(),
    userId: uuid("user_id").notNull(),
    type: text("type").notNull(),
    title: text("title").notNull(),
    lines: jsonb("lines").$type<string[]>().notNull(),
    href: text("href"),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    readAt: timestamptz("read_at"),
    updatedAt: timestamptz("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    createdBy: uuid("created_by").notNull(),
    updatedBy: uuid("updated_by").notNull(),
  },
  (t) => [
    unique("inbox_item_event_user_uq").on(t.eventId, t.userId),
    index("inbox_item_user_list_idx").on(t.userId, t.createdAt, t.id),
  ],
);

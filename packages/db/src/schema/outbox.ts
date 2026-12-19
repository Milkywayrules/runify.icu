import { sql } from "drizzle-orm";
import { index, integer, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { timestamptz } from "./columns";

/** AD-11. Append-only apart from delivery bookkeeping. `id` is the public eventId. */
export const eventOutbox = pgTable(
  "event_outbox",
  {
    id: uuid("id").primaryKey(),
    type: text("type").notNull(),
    envelope: jsonb("envelope").notNull(),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: timestamptz("next_attempt_at").notNull().defaultNow(),
    deliveredAt: timestamptz("delivered_at"),
    lastError: text("last_error"),
  },
  (t) => [
    index("event_outbox_pending_idx").on(t.nextAttemptAt).where(sql`${t.deliveredAt} is null`),
  ],
);

import { type PlatformSettings, ROLES } from "@runify/validation";
import { sql } from "drizzle-orm";
import { check, jsonb, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { audit } from "./columns";

export const userRole = pgTable(
  "user_role",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role", { enum: ROLES }).notNull(),
    ...audit,
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.role] }),
    check(
      "user_role_role_check",
      sql`${t.role} in ('runner', 'race_admin', 'platform_super_admin')`,
    ),
  ],
);

/** One row per switch; a missing row means the default. */
export const platformSetting = pgTable("platform_setting", {
  key: text("key").$type<keyof PlatformSettings>().primaryKey(),
  value: jsonb("value").$type<boolean>().notNull(),
  ...audit,
});

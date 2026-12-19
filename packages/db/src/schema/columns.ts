import { timestamp, uuid } from "drizzle-orm/pg-core";
import { v7 as uuidv7 } from "uuid";

/** Actor for rows written by bootstrap, seeds and signup. Documented in ops-bootstrap.md. */
export const SYSTEM_ACTOR_ID = "00000000-0000-0000-0000-000000000000";

export const timestamptz = (name: string) => timestamp(name, { withTimezone: true });
export const id = () => uuid("id").primaryKey().$defaultFn(uuidv7);

/** AD-5: every domain table spreads these. Actor ids carry no FK so the sentinel and deleted users stay valid. */
export const audit = {
  createdAt: timestamptz("created_at").notNull().defaultNow(),
  updatedAt: timestamptz("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  createdBy: uuid("created_by").notNull(),
  updatedBy: uuid("updated_by").notNull(),
};
export const softDelete = {
  deletedAt: timestamptz("deleted_at"),
  deletedBy: uuid("deleted_by"),
};

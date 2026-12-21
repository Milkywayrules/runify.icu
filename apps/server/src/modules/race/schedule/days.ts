import { categoryRow, eventEdition } from "@runify/db";
import { sql } from "drizzle-orm";

// SQL twins of `raceDaysOf` in @runify/validation: a distance's own race day when it falls within
// the race, else the race's days. Queries using these must join category_row and event_edition.
const within = sql`${categoryRow.raceDate} between ${eventEdition.startDate} and coalesce(${eventEdition.endDate}, ${eventEdition.startDate})`;

export const firstDay = sql<
  string | null
>`case when ${within} then ${categoryRow.raceDate} else ${eventEdition.startDate} end`;

export const lastDay = sql<
  string | null
>`case when ${within} then ${categoryRow.raceDate} else coalesce(${eventEdition.endDate}, ${eventEdition.startDate}) end`;

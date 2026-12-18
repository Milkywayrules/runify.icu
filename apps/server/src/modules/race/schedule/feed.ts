import { randomBytes } from "node:crypto";
import { calendarFeed, type Database } from "@runify/db";
import type { CalendarFeed } from "@runify/validation";
import { eq } from "drizzle-orm";
import { notFound } from "../../../lib/errors";
import { listEntries } from "./entries";
import { buildCalendar } from "./ics";

const FEED_PREFIX = "/api/race/calendar/";
const asFeed = (token: string | undefined): CalendarFeed => ({
  path: token ? `${FEED_PREFIX}${token}.ics` : null,
});

export async function getFeed(db: Database, userId: string): Promise<CalendarFeed> {
  const [found] = await db.select().from(calendarFeed).where(eq(calendarFeed.userId, userId));
  return asFeed(found?.token);
}

/** Creates the runner's feed, or replaces its token so the old URL stops working. */
export async function regenerateFeed(db: Database, userId: string): Promise<CalendarFeed> {
  const token = randomBytes(32).toString("base64url");
  await db
    .insert(calendarFeed)
    .values({ userId, token, createdBy: userId, updatedBy: userId })
    .onConflictDoUpdate({
      target: calendarFeed.userId,
      set: { token, updatedBy: userId, updatedAt: new Date() },
    });
  return asFeed(token);
}

export async function revokeFeed(db: Database, userId: string): Promise<CalendarFeed> {
  await db.delete(calendarFeed).where(eq(calendarFeed.userId, userId));
  return asFeed(undefined);
}

/** The ICS text behind a feed URL; `file` is the last path segment, `<token>.ics`. */
export async function renderFeed(db: Database, file: string, publicUrl: string): Promise<string> {
  const token = file.endsWith(".ics") ? file.slice(0, -4) : null;
  const [found] = token
    ? await db.select().from(calendarFeed).where(eq(calendarFeed.token, token))
    : [];
  if (!found) throw notFound("Calendar");
  return buildCalendar(await listEntries(db, found.userId, "active"), publicUrl);
}

import {
  categoryRow,
  type Database,
  eventEdition,
  registrationAlert,
  SYSTEM_ACTOR_ID,
  scheduleEntry,
} from "@runify/db";
import type { REGISTRATION_MOMENTS } from "@runify/events";
import { recordEvent } from "@runify/events/outbox";
import { and, eq, isNull } from "drizzle-orm";
import { daysBetween, hourInJakarta, todayInJakarta } from "../../../lib/dates";

type Moment = (typeof REGISTRATION_MOMENTS)[number];

const FIRST_HOUR = 7;

/** The closing alert fires 3 days before and again 2 days before, so one day of downtime loses nothing. */
export function momentFor(daysToOpen: number | null, daysToClose: number | null): Moment[] {
  const moments: Moment[] = [];
  if (daysToOpen === 1) moments.push("opens_tomorrow");
  if (daysToOpen === 0) moments.push("opens_today");
  if (daysToClose === 3 || daysToClose === 2) moments.push("closes_soon");
  return moments;
}

/**
 * Sends each due registration alert once. Returns how many users were alerted. The unique key on
 * `registration_alert` decides who wins when two passes or two processes overlap.
 */
export async function sendDueRegistrationAlerts(db: Database, now = new Date()): Promise<number> {
  if (hourInJakarta(now) < FIRST_HOUR) return 0;
  const today = todayInJakarta(now);

  const saved = await db
    .select({
      userId: scheduleEntry.userId,
      categoryRowId: scheduleEntry.categoryRowId,
      editionId: eventEdition.id,
      title: eventEdition.title,
      slug: eventEdition.slug,
      phases: eventEdition.phases,
      opensOn: eventEdition.registrationOpensOn,
      closesOn: eventEdition.registrationClosesOn,
    })
    .from(scheduleEntry)
    .innerJoin(categoryRow, eq(categoryRow.id, scheduleEntry.categoryRowId))
    .innerJoin(eventEdition, eq(eventEdition.id, categoryRow.editionId))
    .where(
      and(
        eq(scheduleEntry.hubVisibility, "active"),
        eq(scheduleEntry.runnerStatus, "planned"),
        eq(categoryRow.publishStatus, "published"),
        isNull(categoryRow.deletedAt),
        eq(eventEdition.publishStatus, "published"),
        isNull(eventEdition.deletedAt),
        eq(eventEdition.eventStatus, "scheduled"),
      ),
    );

  type Group = {
    editionId: string;
    title: string;
    slug: string;
    phaseKey: string;
    phaseName: string | null;
    moment: Moment;
    date: string;
    users: Set<string>;
  };
  const groups = new Map<string, Group>();

  // One runner may have saved several categories of a race; they count once.
  const perRace = new Map<string, { first: (typeof saved)[number]; rows: Set<string> }>();
  for (const s of saved) {
    const key = `${s.userId}:${s.editionId}`;
    const entry = perRace.get(key) ?? { first: s, rows: new Set<string>() };
    entry.rows.add(s.categoryRowId);
    perRace.set(key, entry);
  }

  for (const { first, rows } of perRace.values()) {
    const windows =
      first.phases.length > 0
        ? first.phases
            .filter((p) => p.prices.length === 0 || p.prices.some((x) => rows.has(x.categoryRowId)))
            .map((p) => ({ key: p.id, name: p.name, opensOn: p.opensOn, closesOn: p.closesOn }))
        : [{ key: "all", name: null, opensOn: first.opensOn, closesOn: first.closesOn }];

    for (const w of windows) {
      const toOpen = w.opensOn ? daysBetween(today, w.opensOn) : null;
      const toClose = w.closesOn ? daysBetween(today, w.closesOn) : null;
      for (const moment of momentFor(toOpen, toClose)) {
        const date = (moment === "closes_soon" ? w.closesOn : w.opensOn) as string;
        const key = [first.editionId, w.key, moment, date].join(":");
        const group = groups.get(key) ?? {
          editionId: first.editionId,
          title: first.title,
          slug: first.slug,
          phaseKey: w.key,
          phaseName: w.name,
          moment,
          date,
          users: new Set<string>(),
        };
        group.users.add(first.userId);
        groups.set(key, group);
      }
    }
  }

  let alerted = 0;
  for (const g of groups.values()) {
    alerted += await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(registrationAlert)
        .values(
          [...g.users].map((userId) => ({
            userId,
            editionId: g.editionId,
            phaseKey: g.phaseKey,
            moment: g.moment,
            date: g.date,
          })),
        )
        .onConflictDoNothing()
        .returning({ userId: registrationAlert.userId });
      if (inserted.length === 0) return 0;
      await recordEvent(tx, {
        type: "schedule.registration.alert",
        actorUserId: SYSTEM_ACTOR_ID,
        affectedUserIds: inserted.map((r) => r.userId),
        payload: {
          editionId: g.editionId,
          editionTitle: g.title,
          editionSlug: g.slug,
          phaseName: g.phaseName,
          moment: g.moment,
          date: g.date,
        },
      });
      return inserted.length;
    });
  }
  return alerted;
}

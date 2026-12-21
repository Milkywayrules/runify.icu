import {
  categoryRow,
  type Database,
  eventEdition,
  raceReminder,
  SYSTEM_ACTOR_ID,
  scheduleEntry,
} from "@runify/db";
import { REMINDER_STAGES } from "@runify/events";
import { recordEvent } from "@runify/events/outbox";
import { and, asc, eq, gte, inArray, isNull, lte, sql } from "drizzle-orm";
import { addDays, daysBetween, hourInJakarta, todayInJakarta } from "../../../lib/dates";
import { firstDay } from "./days";

type Stage = (typeof REMINDER_STAGES)[number];

const FIRST_HOUR = 7;

type PackDay = { rowName: string; startsOn: string | null; endsOn: string | null };
type Saved = { rowName: string; racePackStartsOn: string | null; racePackEndsOn: string | null };

/** Collection days by distance. Empty when all of a runner's distances share the same days. */
function packDaysOf(saved: Saved[]): PackDay[] {
  const days = new Set(saved.map((s) => `${s.racePackStartsOn}:${s.racePackEndsOn}`));
  if (days.size < 2) return [];
  return saved.map((s) => ({
    rowName: s.rowName,
    startsOn: s.racePackStartsOn,
    endsOn: s.racePackEndsOn,
  }));
}

/** A stage fires on its day and the day after, so one day of downtime loses nothing. */
export function stageFor(daysUntil: number): Stage | null {
  return REMINDER_STAGES.find((stage) => daysUntil === stage || daysUntil === stage - 1) ?? null;
}

/**
 * Sends each due reminder once. Returns how many users were reminded. The unique key on
 * `race_reminder` decides who wins when two passes or two processes overlap.
 */
export async function sendDueReminders(db: Database, now = new Date()): Promise<number> {
  if (hourInJakarta(now) < FIRST_HOUR) return 0;
  const today = todayInJakarta(now);
  const horizon = addDays(today, Math.max(...REMINDER_STAGES));

  const candidates = await db
    .select({
      userId: scheduleEntry.userId,
      editionId: eventEdition.id,
      title: eventEdition.title,
      rowName: categoryRow.name,
      startDate: firstDay,
      // A category with its own collection dates replaces the race's dates as a pair.
      racePackStartsOn: sql<
        string | null
      >`coalesce(${categoryRow.racePackStartsOn}, ${eventEdition.racePackStartsOn})`,
      racePackEndsOn: sql<
        string | null
      >`case when ${categoryRow.racePackStartsOn} is null then ${eventEdition.racePackEndsOn} else ${categoryRow.racePackEndsOn} end`,
      racePackVenue: eventEdition.racePackVenue,
    })
    .from(scheduleEntry)
    .innerJoin(categoryRow, eq(categoryRow.id, scheduleEntry.categoryRowId))
    .innerJoin(eventEdition, eq(eventEdition.id, categoryRow.editionId))
    .where(
      and(
        eq(scheduleEntry.hubVisibility, "active"),
        inArray(scheduleEntry.runnerStatus, ["planned", "registered"]),
        eq(categoryRow.publishStatus, "published"),
        isNull(categoryRow.deletedAt),
        eq(eventEdition.publishStatus, "published"),
        isNull(eventEdition.deletedAt),
        eq(eventEdition.eventStatus, "scheduled"),
        gte(firstDay, today),
        lte(firstDay, horizon),
      ),
    )
    .orderBy(asc(firstDay), asc(categoryRow.distanceMeters), asc(categoryRow.name));

  // A runner with several distances of one race gets one reminder, counted to the first of them.
  const perRunner = new Map<string, typeof candidates>();
  for (const c of candidates) {
    const key = `${c.userId}:${c.editionId}`;
    perRunner.set(key, [...(perRunner.get(key) ?? []), c]);
  }

  const groups = new Map<
    string,
    {
      first: (typeof candidates)[number];
      packDays: PackDay[];
      stage: Stage;
      days: number;
      users: string[];
    }
  >();
  for (const saved of perRunner.values()) {
    const first = saved[0];
    if (!first?.startDate) continue;
    const days = daysBetween(today, first.startDate);
    const stage = stageFor(days);
    if (stage === null) continue;
    const packDays = packDaysOf(saved);
    const key = JSON.stringify([
      first.editionId,
      first.racePackStartsOn,
      first.racePackEndsOn,
      packDays,
    ]);
    const group = groups.get(key) ?? { first, packDays, stage, days, users: [] };
    group.users.push(first.userId);
    groups.set(key, group);
  }

  let reminded = 0;
  for (const { first, packDays, stage, days, users } of groups.values()) {
    const startDate = first.startDate as string;
    reminded += await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(raceReminder)
        .values(users.map((userId) => ({ userId, editionId: first.editionId, stage, startDate })))
        .onConflictDoNothing()
        .returning({ userId: raceReminder.userId });
      const hasPack = first.racePackStartsOn || first.racePackEndsOn || first.racePackVenue;
      await recordEvent(tx, {
        type: "schedule.race.reminder",
        actorUserId: SYSTEM_ACTOR_ID,
        affectedUserIds: inserted.map((r) => r.userId),
        payload: {
          editionId: first.editionId,
          editionTitle: first.title,
          stage,
          daysUntil: days,
          startDate,
          racePack: hasPack
            ? {
                startsOn: first.racePackStartsOn,
                endsOn: first.racePackEndsOn,
                venue: first.racePackVenue,
              }
            : null,
          ...(packDays.length > 0 ? { packDays } : {}),
        },
      });
      return inserted.length;
    });
  }
  return reminded;
}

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
import { and, eq, gte, inArray, isNull, lte, sql } from "drizzle-orm";
import { addDays, daysBetween, hourInJakarta, todayInJakarta } from "../../../lib/dates";
import type { Deps } from "../../../lib/deps";

type Stage = (typeof REMINDER_STAGES)[number];

const FIRST_HOUR = 7;
const INTERVAL_MS = 10 * 60_000;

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
    .selectDistinct({
      userId: scheduleEntry.userId,
      editionId: eventEdition.id,
      title: eventEdition.title,
      startDate: eventEdition.startDate,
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
        gte(eventEdition.startDate, today),
        lte(eventEdition.startDate, horizon),
      ),
    );

  const groups = new Map<
    string,
    { first: (typeof candidates)[number]; stage: Stage; days: number; users: string[] }
  >();
  for (const c of candidates) {
    if (!c.startDate) continue;
    const days = daysBetween(today, c.startDate);
    const stage = stageFor(days);
    if (stage === null) continue;
    const key = [c.editionId, stage, c.racePackStartsOn, c.racePackEndsOn].join(":");
    const group = groups.get(key) ?? { first: c, stage, days, users: [] };
    group.users.push(c.userId);
    groups.set(key, group);
  }

  let reminded = 0;
  for (const { first, stage, days, users } of groups.values()) {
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
        },
      });
      return inserted.length;
    });
  }
  return reminded;
}

type RunnerDeps = Pick<Deps, "db" | "logger">;

/** Checks for due reminders now and every ten minutes. stop() waits for the pass in flight. */
export function startReminders({ db, logger }: RunnerDeps, { intervalMs = INTERVAL_MS } = {}) {
  let running: Promise<unknown> = Promise.resolve();
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const tick = () => {
    if (stopped) return;
    running = sendDueReminders(db)
      .then((count) => count > 0 && logger.info({ count }, "race reminders queued"))
      .catch((err) => logger.error({ err }, "reminder pass failed"))
      .finally(() => {
        if (!stopped) timer = setTimeout(tick, intervalMs);
      });
  };
  tick();

  return async function stop() {
    stopped = true;
    clearTimeout(timer);
    await running;
  };
}

import {
  afterRaceStep,
  categoryRow,
  type Database,
  type Executor,
  entryFile,
  eventEdition,
  SYSTEM_ACTOR_ID,
  scheduleEntry,
} from "@runify/db";
import type { AFTER_RACE_MISSING } from "@runify/events";
import { recordEvent } from "@runify/events/outbox";
import { and, count, eq, exists, gte, inArray, lt, ne, notExists, or, sql } from "drizzle-orm";
import { addDays, daysBetween, hourInJakarta, todayInJakarta } from "../../../lib/dates";
import { discardPapers, filesOf } from "../files/public";

type Missing = (typeof AFTER_RACE_MISSING)[number];

const FIRST_HOUR = 7;
/** Nobody is asked for memories of a race that ended longer ago than this. */
const ASK_FOR_MEMORIES_DAYS = 14;
/** Day 1, 7 and 30 after the race. Later steps count from the step before, so nothing goes early. */
const REMIND_AFTER_ASK = 6;
const DELETE_AFTER_REMIND = 23;

const lastDay = sql<string>`coalesce(${eventEdition.endDate}, ${eventEdition.startDate})`;

/**
 * The questions after a race, and the deletion of its papers. Papers are only deleted when the
 * reminder that named the date was sent, only if they were there when it was sent, and never when
 * the runner chose to keep them.
 */
export async function runAfterRaceSteps(db: Database, now = new Date()): Promise<number> {
  if (hourInJakarta(now) < FIRST_HOUR) return 0;
  const today = todayInJakarta(now);
  await forgetStepsOfMovedRaces(db);

  const hasPaper = db
    .select({ one: sql`1` })
    .from(entryFile)
    .where(and(eq(entryFile.entryId, scheduleEntry.id), eq(entryFile.kind, "paper")));
  const hasStep = db
    .select({ one: sql`1` })
    .from(afterRaceStep)
    .where(eq(afterRaceStep.entryId, scheduleEntry.id));
  const candidates = await db
    .select({ id: scheduleEntry.id })
    .from(scheduleEntry)
    .innerJoin(categoryRow, eq(categoryRow.id, scheduleEntry.categoryRowId))
    .innerJoin(eventEdition, eq(eventEdition.id, categoryRow.editionId))
    .where(
      and(
        ne(scheduleEntry.runnerStatus, "skipped"),
        eq(eventEdition.eventStatus, "scheduled"),
        lt(lastDay, today),
        or(
          exists(hasPaper),
          and(gte(lastDay, addDays(today, -ASK_FOR_MEMORIES_DAYS)), notExists(hasStep)),
        ),
      ),
    );

  let done = 0;
  for (const { id } of candidates)
    if (await db.transaction((tx) => nextStep(tx, id, today, now))) done++;
  return done;
}

/** A race that got a later date starts over, so an old reminder can never delete new papers. */
async function forgetStepsOfMovedRaces(db: Database) {
  const moved = db
    .select({ id: scheduleEntry.id })
    .from(scheduleEntry)
    .innerJoin(categoryRow, eq(categoryRow.id, scheduleEntry.categoryRowId))
    .innerJoin(eventEdition, eq(eventEdition.id, categoryRow.editionId))
    .where(and(eq(scheduleEntry.id, afterRaceStep.entryId), gte(lastDay, afterRaceStep.doneOn)));
  await db.delete(afterRaceStep).where(exists(moved));
}

/** Does at most one step for one entry, with the entry locked against uploads and "keep". */
async function nextStep(tx: Executor, entryId: string, today: string, now: Date) {
  const [entry] = await tx
    .select()
    .from(scheduleEntry)
    .where(eq(scheduleEntry.id, entryId))
    .for("update");
  if (!entry || entry.runnerStatus === "skipped") return false;
  const [race] = await tx
    .select({
      editionId: eventEdition.id,
      title: eventEdition.title,
      rowName: categoryRow.name,
      status: eventEdition.eventStatus,
      lastDay,
    })
    .from(categoryRow)
    .innerJoin(eventEdition, eq(eventEdition.id, categoryRow.editionId))
    .where(eq(categoryRow.id, entry.categoryRowId));
  if (race?.status !== "scheduled" || !race.lastDay || race.lastDay >= today) return false;

  const files = (await filesOf(tx, [entryId])).get(entryId) ?? [];
  const has = (kind: string) => files.some((f) => f.kind === kind);
  const papers = entry.keepFiles ? 0 : files.filter((f) => f.kind === "paper").length;
  const steps = await tx.select().from(afterRaceStep).where(eq(afterRaceStep.entryId, entryId));
  const step = (name: string) => steps.find((s) => s.step === name);
  const [ask, remind] = [step("ask"), step("remind")];

  const tell = async (
    name: "ask" | "remind" | "deleted",
    missing: Missing[],
    fileCount: number,
    deletesOn: string | null,
  ) => {
    if (missing.length === 0 && fileCount === 0) return false;
    // Two distances of one race give two messages, so each one says which it is about.
    const [saved] = await tx
      .select({ n: count() })
      .from(scheduleEntry)
      .innerJoin(categoryRow, eq(categoryRow.id, scheduleEntry.categoryRowId))
      .where(
        and(
          eq(scheduleEntry.userId, entry.userId),
          ne(scheduleEntry.runnerStatus, "skipped"),
          eq(categoryRow.editionId, race.editionId),
        ),
      );
    await tx
      .insert(afterRaceStep)
      .values({ entryId, step: name, doneOn: today, createdAt: now })
      .onConflictDoNothing();
    await recordEvent(tx, {
      type: "schedule.race.after",
      actorUserId: SYSTEM_ACTOR_ID,
      affectedUserIds: [entry.userId],
      payload: {
        entryId,
        editionTitle: race.title,
        ...((saved?.n ?? 0) > 1 ? { rowName: race.rowName } : {}),
        step: name,
        missing,
        fileCount,
        deletesOn,
      },
    });
    return true;
  };

  if (!ask) {
    const missing: Missing[] = [];
    if (
      entry.runnerStatus !== "dnf" &&
      entry.hubVisibility === "active" &&
      daysBetween(race.lastDay, today) <= ASK_FOR_MEMORIES_DAYS
    ) {
      if (entry.finishSeconds === null) missing.push("finish_time");
      if (!has("certificate")) missing.push("certificate");
      if (!has("photo") && !entry.photosUrl) missing.push("photos");
      if (!has("medal")) missing.push("medal");
    }
    const deletesOn = papers > 0 ? addDays(today, REMIND_AFTER_ASK + DELETE_AFTER_REMIND) : null;
    return tell("ask", missing, papers, deletesOn);
  }
  if (papers === 0) return false;
  if (!remind) {
    if (daysBetween(ask.doneOn, today) < REMIND_AFTER_ASK) return false;
    return tell("remind", [], papers, addDays(today, DELETE_AFTER_REMIND));
  }
  if (daysBetween(remind.doneOn, today) < DELETE_AFTER_REMIND) return false;
  const deleted = await discardPapers(tx, entryId, remind.createdAt);
  return deleted > 0 && tell("deleted", [], deleted, null);
}

/** "Keep my files" ends the countdown. Changing it back starts with a new reminder. */
export async function cancelPaperDeletion(tx: Executor, entryId: string) {
  await tx
    .delete(afterRaceStep)
    .where(
      and(eq(afterRaceStep.entryId, entryId), inArray(afterRaceStep.step, ["remind", "deleted"])),
    );
}

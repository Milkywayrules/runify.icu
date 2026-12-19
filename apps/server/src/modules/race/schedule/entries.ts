import { categoryRow, type Database, type Executor, eventEdition, scheduleEntry } from "@runify/db";
import type { HubVisibility, ScheduleEntry, UpdateEntry } from "@runify/validation";
import { and, asc, eq, isNull, type SQL, sql } from "drizzle-orm";
import { AppError, notFound } from "../../../lib/errors";
import { present } from "../../../lib/patch";
import { toCategoryRow, toEdition } from "../catalog/public";

const joined = (db: Executor) =>
  db
    .select({ entry: scheduleEntry, row: categoryRow, edition: eventEdition })
    .from(scheduleEntry)
    .innerJoin(categoryRow, eq(categoryRow.id, scheduleEntry.categoryRowId))
    .innerJoin(eventEdition, eq(eventEdition.id, categoryRow.editionId));

type Joined = Awaited<ReturnType<typeof joined>>[number];

function toScheduleEntry({ entry, row, edition }: Joined): ScheduleEntry {
  const {
    description: _d,
    organizerName: _o,
    racePackInfo: _r,
    updatedAt: _u,
    ...shown
  } = toEdition(edition);
  return {
    id: entry.id,
    runnerStatus: entry.runnerStatus,
    priority: entry.priority,
    notes: entry.notes,
    hubVisibility: entry.hubVisibility,
    createdAt: entry.createdAt.toISOString(),
    row: toCategoryRow(row),
    edition: shown,
    listed:
      row.publishStatus === "published" &&
      edition.publishStatus === "published" &&
      !row.deletedAt &&
      !edition.deletedAt,
  };
}

async function findEntries(db: Executor, where: SQL | undefined): Promise<ScheduleEntry[]> {
  const rows = await joined(db)
    .where(where)
    .orderBy(
      sql`${eventEdition.startDate} asc nulls last`,
      asc(scheduleEntry.createdAt),
      asc(scheduleEntry.id),
    );
  return rows.map(toScheduleEntry);
}

export const listEntries = (db: Executor, userId: string, visibility: HubVisibility) =>
  findEntries(
    db,
    and(eq(scheduleEntry.userId, userId), eq(scheduleEntry.hubVisibility, visibility)),
  );

async function ownEntry(db: Executor, userId: string, id: string): Promise<ScheduleEntry> {
  const [found] = await findEntries(
    db,
    and(eq(scheduleEntry.id, id), eq(scheduleEntry.userId, userId)),
  );
  if (!found) throw notFound("Schedule entry");
  return found;
}

export async function saveEntry(db: Database, userId: string, categoryRowId: string) {
  const [target] = await db
    .select({ row: categoryRow, edition: eventEdition })
    .from(categoryRow)
    .innerJoin(eventEdition, eq(eventEdition.id, categoryRow.editionId))
    .where(
      and(
        eq(categoryRow.id, categoryRowId),
        eq(categoryRow.publishStatus, "published"),
        isNull(categoryRow.deletedAt),
        eq(eventEdition.publishStatus, "published"),
        isNull(eventEdition.deletedAt),
      ),
    );
  if (!target) throw notFound("Race category");
  if (target.edition.eventStatus === "cancelled")
    throw new AppError("conflict", "This race was cancelled, so it cannot be added");

  // The unique (user, row) index decides who wins when two saves race.
  const [created] = await db
    .insert(scheduleEntry)
    .values({ userId, categoryRowId, createdBy: userId, updatedBy: userId })
    .onConflictDoNothing()
    .returning({ id: scheduleEntry.id });
  if (created) return ownEntry(db, userId, created.id);

  const [existing] = await db
    .select()
    .from(scheduleEntry)
    .where(and(eq(scheduleEntry.userId, userId), eq(scheduleEntry.categoryRowId, categoryRowId)));
  if (!existing) throw new AppError("conflict", "Try again");
  if (existing.hubVisibility === "active")
    throw new AppError("conflict", "This race is already on your schedule");
  await db
    .update(scheduleEntry)
    .set({ hubVisibility: "active", updatedBy: userId })
    .where(eq(scheduleEntry.id, existing.id));
  return ownEntry(db, userId, existing.id);
}

export async function updateEntry(db: Database, userId: string, id: string, patch: UpdateEntry) {
  const set = present(patch);
  if (Object.keys(set).length > 0) {
    const updated = await db
      .update(scheduleEntry)
      .set({ ...set, updatedBy: userId })
      .where(and(eq(scheduleEntry.id, id), eq(scheduleEntry.userId, userId)))
      .returning({ id: scheduleEntry.id });
    if (updated.length === 0) throw notFound("Schedule entry");
  }
  return ownEntry(db, userId, id);
}

export async function deleteEntry(db: Database, userId: string, id: string): Promise<{ ok: true }> {
  const entry = await ownEntry(db, userId, id);
  if (entry.hubVisibility !== "archived")
    throw new AppError("conflict", "Archive this entry before deleting it");
  await db
    .delete(scheduleEntry)
    .where(and(eq(scheduleEntry.id, id), eq(scheduleEntry.hubVisibility, "archived")));
  return { ok: true };
}

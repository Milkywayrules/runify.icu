import { categoryRow, type Database, type Executor, eventEdition, scheduleEntry } from "@runify/db";
import type { EntryFile, HubVisibility, ScheduleEntry, UpdateEntry } from "@runify/validation";
import { raceDaysOf } from "@runify/validation";
import { and, asc, eq, isNull, type SQL, sql } from "drizzle-orm";
import { AppError, notFound } from "../../../lib/errors";
import { present } from "../../../lib/patch";
import { assertFromRaceDay } from "../../../lib/race-day";
import { toCategoryRow, toEdition } from "../catalog/public";
import { discardEntryFiles, filesOf, photosOf, pictureOf } from "../files/public";
import { cancelPaperDeletion } from "./after-race";

const joined = (db: Executor) =>
  db
    .select({ entry: scheduleEntry, row: categoryRow, edition: eventEdition })
    .from(scheduleEntry)
    .innerJoin(categoryRow, eq(categoryRow.id, scheduleEntry.categoryRowId))
    .innerJoin(eventEdition, eq(eventEdition.id, categoryRow.editionId));

type Joined = Awaited<ReturnType<typeof joined>>[number];

function toScheduleEntry(
  { entry, row, edition }: Joined,
  files: EntryFile[],
  picture: string | null,
): ScheduleEntry {
  const {
    description: _d,
    organizerName: _o,
    racePackInfo: _r,
    updatedAt: _u,
    sourceUrl: _s,
    ...shown
  } = toEdition(edition);
  return {
    id: entry.id,
    runnerStatus: entry.runnerStatus,
    priority: entry.priority,
    notes: entry.notes,
    finishSeconds: entry.finishSeconds,
    story: entry.story,
    resultsUrl: entry.resultsUrl,
    photosUrl: entry.photosUrl,
    keepFiles: entry.keepFiles,
    files,
    hubVisibility: entry.hubVisibility,
    createdAt: entry.createdAt.toISOString(),
    row: toCategoryRow(row),
    edition: shown,
    picture,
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
      sql`${eventEdition.expectedMonth} asc nulls last`,
      asc(scheduleEntry.createdAt),
      asc(scheduleEntry.id),
    );
  const [files, photos] = await Promise.all([
    filesOf(
      db,
      rows.map((r) => r.entry.id),
    ),
    photosOf(db, [...new Set(rows.map((r) => r.edition.id))]),
  ]);
  return rows.map((r) =>
    toScheduleEntry(r, files.get(r.entry.id) ?? [], pictureOf(photos.get(r.edition.id))),
  );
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
  const keepsake = set.finishSeconds || set.story || set.resultsUrl || set.photosUrl;
  if (keepsake) {
    const { edition, row } = await ownEntry(db, userId, id);
    assertFromRaceDay(raceDaysOf(edition, row)?.start ?? null);
    if (set.finishSeconds && edition.eventStatus !== "scheduled")
      throw new AppError(
        "conflict",
        `This race was ${edition.eventStatus}, so it has no finish time`,
      );
  }
  if (set.finishSeconds) set.runnerStatus = "completed";
  else if (set.runnerStatus && set.runnerStatus !== "completed") set.finishSeconds = null;
  if (Object.keys(set).length > 0) {
    await db.transaction(async (tx) => {
      const updated = await tx
        .update(scheduleEntry)
        .set({ ...set, updatedBy: userId })
        .where(and(eq(scheduleEntry.id, id), eq(scheduleEntry.userId, userId)))
        .returning({ id: scheduleEntry.id });
      if (updated.length === 0) throw notFound("Schedule entry");
      if (set.keepFiles) await cancelPaperDeletion(tx, id);
    });
  }
  return ownEntry(db, userId, id);
}

export async function deleteEntry(db: Database, userId: string, id: string): Promise<{ ok: true }> {
  const entry = await ownEntry(db, userId, id);
  if (entry.hubVisibility !== "archived")
    throw new AppError("conflict", "Archive this entry before deleting it");
  return db.transaction(async (tx) => {
    // Lock first, so an upload cannot slip in between removing the files and the entry.
    const [locked] = await tx
      .select({ visibility: scheduleEntry.hubVisibility })
      .from(scheduleEntry)
      .where(eq(scheduleEntry.id, id))
      .for("update");
    if (locked?.visibility !== "archived") throw new AppError("conflict", "Try again");
    await discardEntryFiles(tx, id);
    await tx.delete(scheduleEntry).where(eq(scheduleEntry.id, id));
    return { ok: true };
  });
}

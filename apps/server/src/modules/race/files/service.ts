import { categoryRow, type Executor, entryFile, eventEdition, scheduleEntry } from "@runify/db";
import {
  type EntryFile,
  FILE_LIMITS,
  FILE_TYPES,
  type FileKind,
  IMAGE_TYPES,
  MAX_RUNNER_BYTES,
  type Medal,
  raceDaysOf,
} from "@runify/validation";
import { and, asc, desc, eq, isNotNull, sql, sum } from "drizzle-orm";
import { AppError, notFound } from "../../../lib/errors";
import { assertFromRaceDay, assertNotOver } from "../../../lib/race-day";
import { checkFile, cleanName } from "./check";
import { fileUrl, queueCleanup, toEntryFile } from "./public";
import { type FileDeps, storeFile } from "./store";

interface Upload {
  entryId: string;
  kind: FileKind;
  file: File;
}
const TYPES: Record<FileKind, readonly string[]> = {
  paper: FILE_TYPES,
  certificate: FILE_TYPES,
  medal: IMAGE_TYPES,
  photo: IMAGE_TYPES,
};
/** A kind with room for one is replaced, not refused. */
const isSingle = (kind: FileKind) => FILE_LIMITS[kind] === 1;

/** Throws unless the entry is the caller's and takes one more file of this kind. Locks the entry. */
async function assertRoom(tx: Executor, userId: string, { entryId, kind }: Upload) {
  const [entry] = await tx
    .select({
      startDate: eventEdition.startDate,
      endDate: eventEdition.endDate,
      raceDate: categoryRow.raceDate,
      eventStatus: eventEdition.eventStatus,
    })
    .from(scheduleEntry)
    .innerJoin(categoryRow, eq(categoryRow.id, scheduleEntry.categoryRowId))
    .innerJoin(eventEdition, eq(eventEdition.id, categoryRow.editionId))
    .where(and(eq(scheduleEntry.id, entryId), eq(scheduleEntry.userId, userId)))
    .for("update", { of: scheduleEntry });
  if (!entry) throw notFound("Schedule entry");
  const days = raceDaysOf(entry, entry);
  const race = { startDate: days?.start ?? null, endDate: days?.end ?? null };
  if (kind === "paper") assertNotOver({ ...race, eventStatus: entry.eventStatus });
  else assertFromRaceDay(race.startDate);
  if (isSingle(kind)) return;
  const count = await tx.$count(
    entryFile,
    and(eq(entryFile.entryId, entryId), eq(entryFile.kind, kind)),
  );
  if (count >= FILE_LIMITS[kind])
    throw new AppError("conflict", `You can keep up to ${FILE_LIMITS[kind]} ${kind}s for one race`);
}

export async function addFile(deps: FileDeps, userId: string, upload: Upload): Promise<EntryFile> {
  const { entryId, kind, file } = upload;
  // Asked again under the lock that counts; here it saves storing a file that has no chance.
  await assertRoom(deps.db, userId, upload);
  const checked = await checkFile(file, TYPES[kind]);
  return storeFile(deps, checked, async (tx, storageKey) => {
    await assertRoom(tx, userId, upload);
    if (isSingle(kind)) {
      const replaced = await tx
        .delete(entryFile)
        .where(and(eq(entryFile.entryId, entryId), eq(entryFile.kind, kind)))
        .returning({ storageKey: entryFile.storageKey });
      await queueCleanup(
        tx,
        replaced.map((f) => f.storageKey),
      );
    }
    await assertQuota(tx, userId, checked.bytes.length);
    const [saved] = await tx
      .insert(entryFile)
      .values({
        entryId,
        userId,
        kind,
        name: cleanName(file.name, kind),
        contentType: checked.contentType,
        size: checked.bytes.length,
        storageKey,
        // Not the start of the transaction: that can lie before a reminder it waited for.
        createdAt: new Date(),
        createdBy: userId,
        updatedBy: userId,
      })
      .returning();
    if (!saved) throw new Error("insert returned no row");
    return toEntryFile(saved);
  });
}

/** Throws when the runner's files would pass their total. Locks out the runner's other uploads. */
async function assertQuota(tx: Executor, userId: string, size: number) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${userId}, 2))`);
  const [used] = await tx
    .select({ bytes: sum(entryFile.size) })
    .from(entryFile)
    .where(eq(entryFile.userId, userId));
  if (Number(used?.bytes ?? 0) + size > MAX_RUNNER_BYTES)
    throw new AppError(
      "conflict",
      `Your files are at the limit of ${MAX_RUNNER_BYTES / 1024 / 1024} MB. Delete some to add more`,
    );
}

const own = (userId: string, id: string) => and(eq(entryFile.id, id), eq(entryFile.userId, userId));

export async function ownFile({ db }: FileDeps, userId: string, id: string) {
  const [file] = await db.select().from(entryFile).where(own(userId, id));
  if (!file) throw notFound("File");
  return file;
}

export function removeFile({ db }: FileDeps, userId: string, id: string): Promise<{ ok: true }> {
  return db.transaction(async (tx) => {
    const [gone] = await tx.delete(entryFile).where(own(userId, id)).returning();
    if (!gone) throw notFound("File");
    await queueCleanup(tx, [gone.storageKey]);
    return { ok: true };
  });
}

export async function listMedals({ db }: FileDeps, userId: string): Promise<Medal[]> {
  const rows = await db
    .select({
      fileId: entryFile.id,
      entryId: scheduleEntry.id,
      editionTitle: eventEdition.title,
      rowName: categoryRow.name,
      startDate: eventEdition.startDate,
      finishSeconds: scheduleEntry.finishSeconds,
    })
    .from(entryFile)
    .innerJoin(scheduleEntry, eq(scheduleEntry.id, entryFile.entryId))
    .innerJoin(categoryRow, eq(categoryRow.id, scheduleEntry.categoryRowId))
    .innerJoin(eventEdition, eq(eventEdition.id, categoryRow.editionId))
    .where(
      and(
        eq(entryFile.userId, userId),
        eq(entryFile.kind, "medal"),
        isNotNull(eventEdition.startDate),
      ),
    )
    .orderBy(desc(eventEdition.startDate), asc(entryFile.id));
  return rows.map(({ fileId, startDate, ...medal }) => ({
    ...medal,
    startDate: startDate as string,
    url: fileUrl(fileId),
  }));
}

import { type Executor, entryFile, racePhoto, storageCleanup } from "@runify/db";
import type { EntryFile, RacePhoto } from "@runify/validation";
import { and, asc, eq, inArray, lt } from "drizzle-orm";

export const photoUrl = (id: string) => `/api/race/photos/${id}`;
export const fileUrl = (id: string) => `/api/race/files/${id}`;

export const toEntryFile = (f: typeof entryFile.$inferSelect): EntryFile => ({
  id: f.id,
  kind: f.kind,
  name: f.name,
  contentType: f.contentType,
  size: f.size,
  url: fileUrl(f.id),
  createdAt: f.createdAt.toISOString(),
});

function group<T, R>(rows: T[], key: (row: T) => string, map: (row: T) => R): Map<string, R[]> {
  const groups = new Map<string, R[]>();
  for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), map(row)]);
  return groups;
}

/** Private files per schedule entry. The caller must already know the entries belong to the reader. */
export async function filesOf(db: Executor, entryIds: string[]): Promise<Map<string, EntryFile[]>> {
  if (entryIds.length === 0) return new Map();
  const rows = await db
    .select()
    .from(entryFile)
    .where(inArray(entryFile.entryId, entryIds))
    .orderBy(asc(entryFile.createdAt), asc(entryFile.id));
  return group(rows, (f) => f.entryId, toEntryFile);
}

export async function photosOf(
  db: Executor,
  editionIds: string[],
): Promise<Map<string, RacePhoto[]>> {
  if (editionIds.length === 0) return new Map();
  const rows = await db
    .select()
    .from(racePhoto)
    .where(inArray(racePhoto.editionId, editionIds))
    .orderBy(asc(racePhoto.kind), asc(racePhoto.createdAt), asc(racePhoto.id));
  return group(
    rows,
    (p) => p.editionId,
    (p) => ({ id: p.id, kind: p.kind, url: photoUrl(p.id), source: p.source }),
  );
}
export const pictureOf = (photos: RacePhoto[] | undefined) =>
  photos?.find((p) => p.kind === "picture")?.url ?? null;

/** Removes the files of an entry that is about to be deleted; the bytes go in the next cleanup pass. */
export async function discardEntryFiles(tx: Executor, entryId: string): Promise<void> {
  const gone = await tx
    .delete(entryFile)
    .where(inArray(entryFile.entryId, [entryId]))
    .returning({ storageKey: entryFile.storageKey });
  await queueCleanup(
    tx,
    gone.map((f) => f.storageKey),
  );
}

/** Removes the papers of an entry that were added before `before`. Returns how many. */
export async function discardPapers(tx: Executor, entryId: string, before: Date): Promise<number> {
  const gone = await tx
    .delete(entryFile)
    .where(
      and(
        eq(entryFile.entryId, entryId),
        eq(entryFile.kind, "paper"),
        lt(entryFile.createdAt, before),
      ),
    )
    .returning({ storageKey: entryFile.storageKey });
  await queueCleanup(
    tx,
    gone.map((f) => f.storageKey),
  );
  return gone.length;
}

export async function queueCleanup(tx: Executor, keys: string[], dueAt = new Date()) {
  if (keys.length === 0) return;
  await tx
    .insert(storageCleanup)
    .values(keys.map((storageKey) => ({ storageKey, dueAt })))
    .onConflictDoUpdate({ target: storageCleanup.storageKey, set: { dueAt } });
}

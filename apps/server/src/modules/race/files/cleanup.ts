import { type Database, storageCleanup } from "@runify/db";
import type { Storage } from "@runify/storage";
import { and, asc, eq, lte } from "drizzle-orm";

/**
 * Deletes the files whose time has come. Each key has its own short transaction and lock: a second
 * process skips it, an upload that is just being saved keeps it, and one failure stops nothing else.
 */
export async function runStorageCleanup(db: Database, storage: Storage, now = new Date()) {
  const due = await db
    .select({ key: storageCleanup.storageKey })
    .from(storageCleanup)
    .where(lte(storageCleanup.dueAt, now))
    .orderBy(asc(storageCleanup.dueAt));
  let deleted = 0;
  const failures: { key: string; err: unknown }[] = [];
  for (const { key } of due) {
    const mine = eq(storageCleanup.storageKey, key);
    try {
      await db.transaction(async (tx) => {
        const [locked] = await tx
          .select()
          .from(storageCleanup)
          .where(and(mine, lte(storageCleanup.dueAt, now)))
          .for("update", { skipLocked: true });
        if (!locked) return;
        await storage.delete(key);
        await tx.delete(storageCleanup).where(mine);
        deleted++;
      });
    } catch (err) {
      failures.push({ key, err });
    }
  }
  return { deleted, failures };
}

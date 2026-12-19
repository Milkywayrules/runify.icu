import { storageCleanup } from "@runify/db";
import { eq } from "drizzle-orm";
import type { Deps } from "../../../lib/deps";
import { AppError } from "../../../lib/errors";
import type { CheckedFile } from "./check";
import { queueCleanup } from "./public";

export type FileDeps = Pick<Deps, "db" | "storage">;
export type Tx = Parameters<Parameters<Deps["db"]["transaction"]>[0]>[0];

const UPLOAD_GRACE_MS = 60 * 60_000;

/**
 * Stores the bytes, then runs `save` to write the row that names them. The key waits in
 * `storage_cleanup` until that row is saved, so a crash at any point leaves nothing unknown.
 */
export async function storeFile<T>(
  { db, storage }: FileDeps,
  file: CheckedFile,
  save: (tx: Tx, storageKey: string) => Promise<T>,
): Promise<T> {
  const key = `files/${crypto.randomUUID()}`;
  await queueCleanup(db, [key], new Date(Date.now() + UPLOAD_GRACE_MS));
  try {
    await storage.put(key, file.bytes, file.contentType);
    return await db.transaction(async (tx) => {
      const released = await tx
        .delete(storageCleanup)
        .where(eq(storageCleanup.storageKey, key))
        .returning();
      if (released.length === 0) {
        // The cleanup pass was here first, so the bytes may be gone, or written after it.
        await queueCleanup(db, [key]);
        throw new AppError("conflict", "The upload took too long. Try again");
      }
      return save(tx, key);
    });
  } catch (error) {
    // Only an update: when the commit did go through, the key is gone from the queue and must stay so.
    await db
      .update(storageCleanup)
      .set({ dueAt: new Date() })
      .where(eq(storageCleanup.storageKey, key))
      .catch(() => {}); // It is still due in an hour; the first error is the one to report.
    throw error;
  }
}

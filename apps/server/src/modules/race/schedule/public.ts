import { categoryRow, type Executor, scheduleEntry } from "@runify/db";
import { and, eq, inArray } from "drizzle-orm";

/** Users with an active save on one row, or on any row of one edition. */
export async function activeSaverIds(
  db: Executor,
  scope: { rowId: string } | { editionId: string },
): Promise<string[]> {
  const where =
    "rowId" in scope
      ? eq(scheduleEntry.categoryRowId, scope.rowId)
      : eq(categoryRow.editionId, scope.editionId);
  const rows = await db
    .selectDistinct({ userId: scheduleEntry.userId })
    .from(scheduleEntry)
    .innerJoin(categoryRow, eq(categoryRow.id, scheduleEntry.categoryRowId))
    .where(and(where, eq(scheduleEntry.hubVisibility, "active")));
  return rows.map((r) => r.userId);
}

/** True when any runner, archived or not, still references one of the rows. */
export async function hasEntries(db: Executor, rowIds: string[]): Promise<boolean> {
  if (rowIds.length === 0) return false;
  return (await db.$count(scheduleEntry, inArray(scheduleEntry.categoryRowId, rowIds))) > 0;
}

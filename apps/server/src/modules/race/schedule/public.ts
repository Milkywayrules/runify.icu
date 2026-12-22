import { categoryRow, type Executor, scheduleEntry } from "@runify/db";
import { and, countDistinct, eq, inArray } from "drizzle-orm";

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

/** How many runners have each race in My races. Races nobody saved are missing from the map. */
export async function saveCounts(db: Executor, editionIds: string[]): Promise<Map<string, number>> {
  if (editionIds.length === 0) return new Map();
  const rows = await db
    .select({ editionId: categoryRow.editionId, saves: countDistinct(scheduleEntry.userId) })
    .from(scheduleEntry)
    .innerJoin(categoryRow, eq(categoryRow.id, scheduleEntry.categoryRowId))
    .where(
      and(inArray(categoryRow.editionId, editionIds), eq(scheduleEntry.hubVisibility, "active")),
    )
    .groupBy(categoryRow.editionId);
  return new Map(rows.map((r) => [r.editionId, r.saves]));
}

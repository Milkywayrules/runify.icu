import { categoryRow, type Database } from "@runify/db";
import {
  type CreateCategoryRow,
  categoryRowProblems,
  type Leg,
  type UpdateCategoryRow,
} from "@runify/validation";
import { and, eq, isNull } from "drizzle-orm";
import { AppError, assertNoProblems, notFound } from "../../../lib/errors";
import { present } from "../../../lib/patch";
import { hasEntries } from "../schedule/public";
import { rowChanges } from "./changes";
import { announceRow } from "./events";
import { assertGates, assertRowGate } from "./gate";
import { lockEdition, type Tx } from "./lock";
import { detailOf, liveRows } from "./queries";
import type { EditionRecord, RowRecord } from "./shape";

const sumOf = (legs: Leg[]) => legs.reduce((total, leg) => total + leg.distanceMeters, 0);

/**
 * Every row write locks the edition first, then the row: the link gate spans both, and
 * a fixed order keeps concurrent edits from deadlocking.
 */
async function lockRow(tx: Tx, id: string) {
  const live = and(eq(categoryRow.id, id), isNull(categoryRow.deletedAt));
  const [owner] = await tx
    .select({ editionId: categoryRow.editionId })
    .from(categoryRow)
    .where(live);
  if (!owner) throw notFound("Category");
  const edition = await lockEdition(tx, owner.editionId);
  const [row] = await tx.select().from(categoryRow).where(live).for("update");
  if (!row) throw notFound("Category");
  return { row, edition };
}

/** Writes `values` when they change something, checks the gates, announces; returns the edition detail. */
async function save(
  tx: Tx,
  actorId: string,
  edition: EditionRecord,
  before: RowRecord,
  values: Partial<RowRecord>,
) {
  const next = { ...before, ...values };
  assertNoProblems(categoryRowProblems(next));
  const derived = next.legs.length > 0 ? { ...values, distanceMeters: sumOf(next.legs) } : values;
  const after = { ...before, ...derived };
  if (rowChanges(before, after).length === 0) return detailOf(tx, edition);

  const [saved] = await tx
    .update(categoryRow)
    .set({ ...derived, updatedBy: actorId })
    .where(eq(categoryRow.id, before.id))
    .returning();
  if (!saved) throw new Error("row vanished while locked");
  if (saved.publishStatus === "published" && before.publishStatus !== "published")
    assertRowGate(saved, edition);
  assertGates(edition, await liveRows(tx, edition.id));
  await announceRow(tx, actorId, edition, before, saved);
  return detailOf(tx, edition);
}

export function createRow(
  db: Database,
  actorId: string,
  editionId: string,
  input: CreateCategoryRow,
) {
  return db.transaction(async (tx) => {
    const edition = await lockEdition(tx, editionId);
    assertNoProblems(
      categoryRowProblems({ feeMin: input.feeMin ?? null, feeMax: input.feeMax ?? null }),
    );
    const legs = input.legs ?? [];
    await tx.insert(categoryRow).values({
      ...input,
      editionId,
      distanceMeters: legs.length > 0 ? sumOf(legs) : input.distanceMeters,
      createdBy: actorId,
      updatedBy: actorId,
    });
    return detailOf(tx, edition);
  });
}

export function updateRow(db: Database, actorId: string, id: string, patch: UpdateCategoryRow) {
  return db.transaction(async (tx) => {
    const { row, edition } = await lockRow(tx, id);
    return save(tx, actorId, edition, row, present(patch));
  });
}

export function setRowPublishStatus(
  db: Database,
  actorId: string,
  id: string,
  status: "published" | "unpublished",
) {
  return db.transaction(async (tx) => {
    const { row, edition } = await lockRow(tx, id);
    if (status === "unpublished" && row.publishStatus === "draft")
      throw new AppError(
        "conflict",
        "A draft was never published, so there is nothing to unpublish",
      );
    return save(tx, actorId, edition, row, { publishStatus: status });
  });
}

export function deleteRow(db: Database, actorId: string, id: string) {
  return db.transaction(async (tx) => {
    const { row, edition } = await lockRow(tx, id);
    if (row.publishStatus === "published")
      throw new AppError("conflict", "Unpublish this category before deleting it");
    if (await hasEntries(tx, [id]))
      throw new AppError(
        "conflict",
        "Runners still have this category on their schedules, so it cannot be deleted. Unpublish it instead.",
      );
    await tx
      .update(categoryRow)
      .set({ deletedAt: new Date(), deletedBy: actorId, updatedBy: actorId })
      .where(eq(categoryRow.id, id));
    assertGates(edition, await liveRows(tx, edition.id));
    return detailOf(tx, edition);
  });
}

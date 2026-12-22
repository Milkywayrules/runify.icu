import { categoryRow, type Database, type Executor, eventEdition } from "@runify/db";
import {
  type CreateCategoryRow,
  categoryRowProblems,
  type Leg,
  phaseFees,
  type UpdateCategoryRow,
} from "@runify/validation";
import { and, eq, isNull } from "drizzle-orm";
import { AppError, assertNoProblems, notFound } from "../../../lib/errors";
import { present } from "../../../lib/patch";
import { type AuditSource, changesBetween, recordAudit } from "../../history";
import { hasEntries } from "../schedule/public";
import { announceRow } from "./events";
import { assertGates, assertRowGate } from "./gate";
import { lockEdition, type Tx } from "./lock";
import { detailOf, liveRows } from "./queries";
import type { EditionRecord, RowRecord } from "./shape";

const audited = (
  actorId: string,
  action: "created" | "updated" | "published" | "unpublished" | "deleted",
  row: Pick<RowRecord, "id" | "editionId">,
) =>
  ({
    actorId,
    action,
    entityType: "category_row",
    entityId: row.id,
    parentId: row.editionId,
  }) as const;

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
  // Phase prices decide the fee range, whatever the caller sent.
  const priced = { ...values, ...phaseFees(edition.phases, before.id) };
  const next = { ...before, ...priced };
  assertNoProblems(categoryRowProblems(next, edition));
  const derived = next.legs.length > 0 ? { ...priced, distanceMeters: sumOf(next.legs) } : priced;
  const after = { ...before, ...derived };
  if (Object.keys(changesBetween(before, after)).length === 0) return detailOf(tx, edition);

  const [saved] = await tx
    .update(categoryRow)
    .set({ ...derived, updatedBy: actorId })
    .where(eq(categoryRow.id, before.id))
    .returning();
  if (!saved) throw new Error("row vanished while locked");
  if (saved.publishStatus === "published" && before.publishStatus !== "published")
    assertRowGate(saved, edition);
  assertGates(edition, await liveRows(tx, edition.id));
  const listed = saved.publishStatus;
  const action = listed === before.publishStatus || listed === "draft" ? "updated" : listed;
  await recordAudit(tx, { ...audited(actorId, action, saved), before, after: saved });
  await announceRow(tx, actorId, edition, before, saved);
  return detailOf(tx, edition);
}

/** Inserts a draft category inside the caller's transaction. */
export async function insertRow(
  tx: Executor,
  actorId: string,
  editionId: string,
  input: CreateCategoryRow,
  source?: AuditSource,
  race?: { startDate: string | null; endDate: string | null },
): Promise<RowRecord> {
  assertNoProblems(
    categoryRowProblems(
      {
        feeMin: input.feeMin ?? null,
        feeMax: input.feeMax ?? null,
        raceDate: input.raceDate,
        racePackStartsOn: input.racePackStartsOn,
        racePackEndsOn: input.racePackEndsOn,
      },
      race,
    ),
  );
  const legs = input.legs ?? [];
  const [created] = await tx
    .insert(categoryRow)
    .values({
      ...input,
      editionId,
      distanceMeters: legs.length > 0 ? sumOf(legs) : input.distanceMeters,
      createdBy: actorId,
      updatedBy: actorId,
    })
    .returning();
  if (!created) throw new Error("category was not created");
  await recordAudit(tx, { ...audited(actorId, "created", created), source, after: created });
  return created;
}

export function createRow(
  db: Database,
  actorId: string,
  editionId: string,
  input: CreateCategoryRow,
) {
  return db.transaction(async (tx) => {
    const edition = await lockEdition(tx, editionId);
    await insertRow(tx, actorId, editionId, input, undefined, edition);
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
    await recordAudit(tx, { ...audited(actorId, "deleted", row), before: row });
    assertGates(edition, await liveRows(tx, edition.id));
    return detailOf(tx, await dropPrices(tx, actorId, edition, id));
  });
}

/** Takes a deleted category out of the phase prices. */
async function dropPrices(tx: Tx, actorId: string, edition: EditionRecord, rowId: string) {
  if (!edition.phases.some((p) => p.prices.some((x) => x.categoryRowId === rowId))) return edition;
  const phases = edition.phases.map((p) => ({
    ...p,
    prices: p.prices.filter((x) => x.categoryRowId !== rowId),
  }));
  const [after] = await tx
    .update(eventEdition)
    .set({ phases, updatedBy: actorId })
    .where(eq(eventEdition.id, edition.id))
    .returning();
  if (!after) throw new Error("edition vanished while locked");
  await recordAudit(tx, {
    actorId,
    action: "updated",
    entityType: "event_edition",
    entityId: edition.id,
    before: edition,
    after,
  });
  return after;
}

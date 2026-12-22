import { categoryRow, type Executor } from "@runify/db";
import { type Phase, phaseFees, phaseWindow } from "@runify/validation";
import { eq } from "drizzle-orm";
import { assertNoProblems } from "../../../lib/errors";
import { type AuditSource, recordAudit } from "../../history";
import type { EditionRecord, RowRecord } from "./shape";

/** Columns that follow from a race's own values. Apply to every write of an edition. */
export function derivedEdition(
  next: Pick<EditionRecord, "phases" | "startDate" | "expectedMonth">,
) {
  return {
    ...(phaseWindow(next.phases) ?? {}),
    ...(next.startDate ? { expectedMonth: null } : {}),
  };
}

export function assertPhaseRows(phases: Phase[], rows: Pick<RowRecord, "id">[]) {
  const known = new Set(rows.map((r) => r.id));
  const problems: Record<string, string> = {};
  phases.forEach((phase, i) => {
    if (phase.prices.some((p) => !known.has(p.categoryRowId)))
      problems[`phases.${i}.prices`] = "A price belongs to a category this race does not have";
  });
  assertNoProblems(problems);
}

/**
 * Copies the fee range of the phases to the categories. Quiet on purpose: the race change already
 * tells savers about the new prices, and one change must give one notice.
 * A range that came from `before` goes when the phases no longer price the category. With no phases
 * left it stays, like the registration dates: both are the admin's to edit again.
 */
export async function syncFees(
  tx: Executor,
  actorId: string,
  edition: EditionRecord,
  rows: RowRecord[],
  { before = [], source }: { before?: Phase[]; source?: AuditSource } = {},
) {
  for (const row of rows) {
    const unpriced = edition.phases.length > 0 && phaseFees(before, row.id) !== null;
    const fees =
      phaseFees(edition.phases, row.id) ?? (unpriced ? { feeMin: null, feeMax: null } : null);
    if (!fees || (fees.feeMin === row.feeMin && fees.feeMax === row.feeMax)) continue;
    await tx
      .update(categoryRow)
      .set({ ...fees, updatedBy: actorId })
      .where(eq(categoryRow.id, row.id));
    await recordAudit(tx, {
      actorId,
      source,
      action: "updated",
      entityType: "category_row",
      entityId: row.id,
      parentId: edition.id,
      before: row,
      after: { ...row, ...fees },
    });
  }
}

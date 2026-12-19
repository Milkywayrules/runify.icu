import { AppError } from "../../../lib/errors";
import type { EditionRecord, RowRecord } from "./shape";

const refuse = (message: string) => new AppError("bad_request", message, { links: message });

/** A row can only be listed when it, or its edition, carries a link. */
export function assertRowGate(
  row: Pick<RowRecord, "links">,
  edition: Pick<EditionRecord, "links">,
) {
  if (row.links.length === 0 && edition.links.length === 0)
    throw refuse("Add at least one link to this category or its edition first");
}

/**
 * Run after every change to a published edition or its rows, so removing the last
 * link can never leave something listed that runners cannot follow.
 */
export function assertGates(edition: EditionRecord, liveRows: RowRecord[]) {
  if (edition.publishStatus !== "published") return;
  if (edition.links.length === 0 && liveRows.every((r) => r.links.length === 0))
    throw refuse("A listed edition needs at least one link");
  for (const row of liveRows) if (row.publishStatus === "published") assertRowGate(row, edition);
}

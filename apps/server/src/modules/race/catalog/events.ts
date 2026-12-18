import type { Executor } from "@runify/db";
import { recordEvent } from "@runify/events/outbox";
import { activeSaverIds } from "../schedule/public";
import { editionChanges, rowChanges } from "./changes";
import type { EditionRecord, RowRecord } from "./shape";

/** Call with the transaction that wrote the change. Emits nothing when no field differs. */
export async function announceEdition(
  tx: Executor,
  actorId: string,
  before: EditionRecord,
  after: EditionRecord,
) {
  const changes = editionChanges(before, after);
  if (changes.length === 0) return;
  await recordEvent(tx, {
    type: "catalog.event_edition.updated",
    actorUserId: actorId,
    affectedUserIds: await activeSaverIds(tx, { editionId: after.id }),
    payload: { editionId: after.id, editionTitle: after.title, editionSlug: after.slug, changes },
  });
}

export async function announceRow(
  tx: Executor,
  actorId: string,
  edition: EditionRecord,
  before: RowRecord,
  after: RowRecord,
) {
  const changes = rowChanges(before, after);
  if (changes.length === 0) return;
  await recordEvent(tx, {
    type: "catalog.category_row.updated",
    actorUserId: actorId,
    affectedUserIds: await activeSaverIds(tx, { rowId: after.id }),
    payload: {
      categoryRowId: after.id,
      editionId: edition.id,
      editionTitle: edition.title,
      editionSlug: edition.slug,
      rowName: after.name,
      changes,
    },
  });
}

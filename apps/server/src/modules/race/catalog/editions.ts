import { categoryRow, type Database, eventEdition } from "@runify/db";
import type { PublishStatus } from "@runify/validation";
import { type CreateEdition, editionProblems, type UpdateEdition } from "@runify/validation";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { AppError, assertNoProblems } from "../../../lib/errors";
import { present } from "../../../lib/patch";
import { hasEntries } from "../schedule/public";
import { editionChanges } from "./changes";
import { announceEdition } from "./events";
import { assertGates } from "./gate";
import { lockEdition } from "./lock";
import { detailOf, liveRows } from "./queries";
import type { EditionRecord } from "./shape";
import { uniqueSlug } from "./slug";

/** `unpublished` means it was listed once, so only a draft has never been public. */
const neverPublished = (e: EditionRecord) => e.publishStatus === "draft";

export function createEdition(db: Database, actorId: string, input: CreateEdition) {
  assertNoProblems(
    editionProblems({
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? null,
      registrationOpensOn: input.registrationOpensOn ?? null,
      registrationClosesOn: input.registrationClosesOn ?? null,
      racePackStartsOn: input.racePackStartsOn ?? null,
      racePackEndsOn: input.racePackEndsOn ?? null,
    }),
  );
  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(eventEdition)
      .values({
        ...input,
        slug: await uniqueSlug(tx, input.title),
        createdBy: actorId,
        updatedBy: actorId,
      })
      .returning();
    if (!created) throw new Error("edition was not created");
    return detailOf(tx, created);
  });
}

export function updateEdition(db: Database, actorId: string, id: string, patch: UpdateEdition) {
  return db.transaction(async (tx) => {
    const before = await lockEdition(tx, id);
    const set = present(patch);
    assertNoProblems(editionProblems({ ...before, ...set }));
    const title = set.title;
    const slug =
      title && title !== before.title && neverPublished(before)
        ? await uniqueSlug(tx, title, id)
        : before.slug;

    if (editionChanges(before, { ...before, ...set }).length === 0) return detailOf(tx, before);

    const [after] = await tx
      .update(eventEdition)
      .set({ ...set, slug, updatedBy: actorId })
      .where(eq(eventEdition.id, id))
      .returning();
    if (!after) throw new Error("edition vanished while locked");
    const rows = await liveRows(tx, id);
    assertGates(after, rows);
    await announceEdition(tx, actorId, before, after);
    return detailOf(tx, after);
  });
}

export function setEditionPublishStatus(
  db: Database,
  actorId: string,
  id: string,
  status: "published" | "unpublished",
) {
  return db.transaction(async (tx) => {
    const before = await lockEdition(tx, id);
    if (before.publishStatus === status) return detailOf(tx, before);
    if (status === "unpublished" && before.publishStatus === "draft")
      throw new AppError(
        "conflict",
        "A draft was never published, so there is nothing to unpublish",
      );

    const [after] = await tx
      .update(eventEdition)
      .set({ publishStatus: status satisfies PublishStatus, updatedBy: actorId })
      .where(eq(eventEdition.id, id))
      .returning();
    if (!after) throw new Error("edition vanished while locked");
    assertGates(after, await liveRows(tx, id));
    await announceEdition(tx, actorId, before, after);
    return detailOf(tx, after);
  });
}

export function deleteEdition(db: Database, actorId: string, id: string): Promise<{ ok: true }> {
  return db.transaction(async (tx) => {
    const edition = await lockEdition(tx, id);
    if (edition.publishStatus === "published")
      throw new AppError("conflict", "Unpublish this edition before deleting it");
    const rowIds = (
      await tx.select({ id: categoryRow.id }).from(categoryRow).where(eq(categoryRow.editionId, id))
    ).map((r) => r.id);
    if (await hasEntries(tx, rowIds))
      throw new AppError(
        "conflict",
        "Runners still have this race on their schedules, so it cannot be deleted. Unpublish it instead.",
      );
    const gone = { deletedAt: new Date(), deletedBy: actorId, updatedBy: actorId };
    await tx
      .update(categoryRow)
      .set(gone)
      .where(and(inArray(categoryRow.id, rowIds), isNull(categoryRow.deletedAt)));
    await tx.update(eventEdition).set(gone).where(eq(eventEdition.id, id));
    return { ok: true };
  });
}

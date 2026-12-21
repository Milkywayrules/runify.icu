import { categoryRow, type Database, type Executor, eventEdition } from "@runify/db";
import type { PublishStatus } from "@runify/validation";
import { type CreateEdition, editionProblems, type UpdateEdition } from "@runify/validation";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { AppError, assertNoProblems } from "../../../lib/errors";
import { present } from "../../../lib/patch";
import { type AuditSource, changesBetween, recordAudit } from "../../history";
import { hasEntries } from "../schedule/public";
import { announceEdition } from "./events";
import { assertGates } from "./gate";
import { lockEdition } from "./lock";
import { assertPhaseRows, derivedEdition, syncFees } from "./phases";
import { detailOf, liveRows } from "./queries";
import type { EditionRecord } from "./shape";
import { uniqueSlug } from "./slug";

/** `unpublished` means it was listed once, so only a draft has never been public. */
const audited = (
  actorId: string,
  action: "created" | "updated" | "published" | "unpublished" | "deleted",
  id: string,
) => ({ actorId, action, entityType: "event_edition", entityId: id }) as const;

const neverPublished = (e: EditionRecord) => e.publishStatus === "draft";

/** Inserts a draft inside the caller's transaction; prices need categories, so they come later. */
export async function insertEdition(
  tx: Executor,
  actorId: string,
  input: CreateEdition,
  source?: AuditSource,
): Promise<EditionRecord> {
  if (input.phases) assertPhaseRows(input.phases, []);
  assertNoProblems(
    editionProblems({
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? null,
      registrationOpensOn: input.registrationOpensOn ?? null,
      registrationClosesOn: input.registrationClosesOn ?? null,
      racePackStartsOn: input.racePackStartsOn ?? null,
      racePackEndsOn: input.racePackEndsOn ?? null,
      phases: input.phases,
    }),
  );
  const [created] = await tx
    .insert(eventEdition)
    .values({
      ...input,
      ...derivedEdition({
        phases: input.phases ?? [],
        startDate: input.startDate ?? null,
        expectedMonth: input.expectedMonth ?? null,
      }),
      slug: await uniqueSlug(tx, input.title),
      createdBy: actorId,
      updatedBy: actorId,
    })
    .returning();
  if (!created) throw new Error("edition was not created");
  await recordAudit(tx, { ...audited(actorId, "created", created.id), source, after: created });
  return created;
}

export function createEdition(db: Database, actorId: string, input: CreateEdition) {
  return db.transaction(async (tx) => detailOf(tx, await insertEdition(tx, actorId, input)));
}

export function updateEdition(db: Database, actorId: string, id: string, patch: UpdateEdition) {
  return db.transaction(async (tx) => {
    const before = await lockEdition(tx, id);
    const asked = present(patch);
    const merged = { ...before, ...asked };
    assertNoProblems(editionProblems(merged));
    const rows = await liveRows(tx, id);
    if (asked.phases) assertPhaseRows(asked.phases, rows);
    const set = { ...asked, ...derivedEdition(merged) };
    const title = set.title;
    const slug =
      title && title !== before.title && neverPublished(before)
        ? await uniqueSlug(tx, title, id)
        : before.slug;

    if (Object.keys(changesBetween(before, { ...before, ...set })).length === 0)
      return detailOf(tx, before);

    const [after] = await tx
      .update(eventEdition)
      .set({ ...set, slug, updatedBy: actorId })
      .where(eq(eventEdition.id, id))
      .returning();
    if (!after) throw new Error("edition vanished while locked");
    assertGates(after, rows);
    await recordAudit(tx, { ...audited(actorId, "updated", id), before, after });
    if (asked.phases) await syncFees(tx, actorId, after, rows, { before: before.phases });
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
      .set({
        publishStatus: status satisfies PublishStatus,
        // Publishing a race for the first time counts as a check.
        ...(status === "published" && !before.checkedAt
          ? { checkedAt: new Date(), checkedBy: actorId }
          : {}),
        updatedBy: actorId,
      })
      .where(eq(eventEdition.id, id))
      .returning();
    if (!after) throw new Error("edition vanished while locked");
    assertGates(after, await liveRows(tx, id));
    await recordAudit(tx, { ...audited(actorId, status, id), before, after });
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
    await recordAudit(tx, { ...audited(actorId, "deleted", id), before: edition });
    return { ok: true };
  });
}

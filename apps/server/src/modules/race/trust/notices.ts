import { type Database, eventEdition, raceNotice } from "@runify/db";
import { recordEvent } from "@runify/events/outbox";
import type { EditionDetail, PostNotice } from "@runify/validation";
import { and, eq, isNull } from "drizzle-orm";
import type { z } from "zod";
import { AppError, notFound } from "../../../lib/errors";
import { recordAudit } from "../../history";
import { adminDetail, lockEdition } from "../catalog/public";
import { activeSaverIds } from "../schedule/public";

export function postNotice(
  db: Database,
  actorId: string,
  editionId: string,
  input: z.output<typeof PostNotice>,
): Promise<EditionDetail> {
  return db.transaction(async (tx) => {
    const edition = await lockEdition(tx, editionId);
    if (edition.publishStatus !== "published")
      throw new AppError("conflict", "Only a listed race can carry a notice");
    const [notice] = await tx
      .insert(raceNotice)
      .values({ editionId, text: input.text, createdBy: actorId, updatedBy: actorId })
      .returning();
    if (!notice) throw new Error("notice was not created");
    await recordAudit(tx, {
      actorId,
      action: "created",
      entityType: "race_notice",
      entityId: notice.id,
      parentId: editionId,
      after: notice,
    });
    const savers = await activeSaverIds(tx, { editionId });
    if (savers.length > 0)
      await recordEvent(tx, {
        type: "catalog.notice.posted",
        actorUserId: actorId,
        affectedUserIds: savers,
        payload: {
          noticeId: notice.id,
          editionId,
          editionTitle: edition.title,
          editionSlug: edition.slug,
          text: notice.text,
        },
      });
    return adminDetail(tx, editionId);
  });
}

export function takeDownNotice(db: Database, actorId: string, id: string): Promise<EditionDetail> {
  return db.transaction(async (tx) => {
    const [notice] = await tx
      .select()
      .from(raceNotice)
      .where(and(eq(raceNotice.id, id), isNull(raceNotice.deletedAt)))
      .for("update");
    if (!notice) throw notFound("Notice");
    await tx
      .update(raceNotice)
      .set({ deletedAt: new Date(), deletedBy: actorId, updatedBy: actorId })
      .where(eq(raceNotice.id, id));
    await recordAudit(tx, {
      actorId,
      action: "deleted",
      entityType: "race_notice",
      entityId: id,
      parentId: notice.editionId,
      before: notice,
    });
    return adminDetail(tx, notice.editionId);
  });
}

/** Quiet on purpose: nobody is told that a race was checked. */
export function markChecked(db: Database, actorId: string, id: string): Promise<EditionDetail> {
  return db.transaction(async (tx) => {
    const before = await lockEdition(tx, id);
    const [after] = await tx
      .update(eventEdition)
      .set({ checkedAt: new Date(), checkedBy: actorId, updatedBy: actorId })
      .where(eq(eventEdition.id, id))
      .returning();
    if (!after) throw new Error("edition vanished while locked");
    await recordAudit(tx, {
      actorId,
      action: "updated",
      entityType: "event_edition",
      entityId: id,
      before,
      after,
    });
    return adminDetail(tx, id);
  });
}

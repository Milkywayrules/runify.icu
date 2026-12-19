import { type Executor, eventEdition, racePhoto } from "@runify/db";
import {
  IMAGE_TYPES,
  MAX_GALLERY_PHOTOS,
  type RacePhoto,
  type RacePhotoUpload,
} from "@runify/validation";
import { and, eq } from "drizzle-orm";
import type { z } from "zod";
import { AppError, notFound } from "../../../lib/errors";
import { recordAudit } from "../../history";
import { lockEdition } from "../catalog/public";
import { checkFile } from "./check";
import { photoUrl, queueCleanup } from "./public";
import { type FileDeps, storeFile, type Tx } from "./store";

type Upload = z.infer<typeof RacePhotoUpload> & { file: File };
type PhotoRecord = typeof racePhoto.$inferSelect;

const recorded = ({ kind, source, contentType, size }: PhotoRecord) => ({
  kind,
  source,
  contentType,
  size,
});

async function assertRoom(tx: Tx, editionId: string, kind: Upload["kind"]) {
  await lockEdition(tx, editionId);
  if (kind === "picture") return;
  const count = await tx.$count(
    racePhoto,
    and(eq(racePhoto.editionId, editionId), eq(racePhoto.kind, "gallery")),
  );
  if (count >= MAX_GALLERY_PHOTOS)
    throw new AppError("conflict", `A race can have up to ${MAX_GALLERY_PHOTOS} photos`);
}

async function forget(tx: Executor, actorId: string, photo: PhotoRecord) {
  await queueCleanup(tx, [photo.storageKey]);
  await recordAudit(tx, {
    actorId,
    action: "deleted",
    entityType: "race_photo",
    entityId: photo.id,
    parentId: photo.editionId,
    before: recorded(photo),
  });
}

export async function addPhoto(
  deps: FileDeps,
  actorId: string,
  editionId: string,
  { kind, source, file }: Upload,
): Promise<RacePhoto> {
  await deps.db.transaction((tx) => assertRoom(tx, editionId, kind));
  const checked = await checkFile(file, IMAGE_TYPES);
  return storeFile(deps, checked, async (tx, storageKey) => {
    await assertRoom(tx, editionId, kind);
    if (kind === "picture") {
      const replaced = await tx
        .delete(racePhoto)
        .where(and(eq(racePhoto.editionId, editionId), eq(racePhoto.kind, "picture")))
        .returning();
      for (const photo of replaced) await forget(tx, actorId, photo);
    }
    const [saved] = await tx
      .insert(racePhoto)
      .values({
        editionId,
        kind,
        source,
        contentType: checked.contentType,
        size: checked.bytes.length,
        storageKey,
        createdBy: actorId,
        updatedBy: actorId,
      })
      .returning();
    if (!saved) throw new Error("insert returned no row");
    await recordAudit(tx, {
      actorId,
      action: "created",
      entityType: "race_photo",
      entityId: saved.id,
      parentId: editionId,
      after: recorded(saved),
    });
    return { id: saved.id, kind: saved.kind, url: photoUrl(saved.id), source: saved.source };
  });
}

export function removePhoto({ db }: FileDeps, actorId: string, id: string): Promise<{ ok: true }> {
  return db.transaction(async (tx) => {
    const [gone] = await tx.delete(racePhoto).where(eq(racePhoto.id, id)).returning();
    if (!gone) throw notFound("Photo");
    await forget(tx, actorId, gone);
    return { ok: true };
  });
}

/** `listed` is false while the race is not public; only race admins may then see the photo. */
export async function findPhoto({ db }: FileDeps, id: string) {
  const [found] = await db
    .select({
      photo: racePhoto,
      publishStatus: eventEdition.publishStatus,
      deletedAt: eventEdition.deletedAt,
    })
    .from(racePhoto)
    .innerJoin(eventEdition, eq(eventEdition.id, racePhoto.editionId))
    .where(eq(racePhoto.id, id));
  if (!found) throw notFound("Photo");
  return { photo: found.photo, listed: found.publishStatus === "published" && !found.deletedAt };
}

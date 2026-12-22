import { type EntryFile, FileKind, type Medal, RacePhotoUpload, Uuid } from "@runify/validation";
import { Elysia } from "elysia";
import { z } from "zod";
import type { Deps } from "../../../lib/deps";
import { notFound } from "../../../lib/errors";
import { IdParam } from "../../../lib/params";
import type { SessionGuard } from "../../account/rbac";
import { inlineAs } from "./check";
import { addPhoto, findPhoto, removePhoto } from "./photos";
import { addFile, listMedals, ownFile, removeFile } from "./service";
import type { FileDeps } from "./store";

const file = z.file("Choose a file");
const signedIn = { allow: [] };
const admin = { allow: ["race_admin" as const], params: IdParam };

/** A response for bytes that came from a user: the browser may show them and do nothing else. */
async function serve(
  { storage }: FileDeps,
  stored: { storageKey: string; contentType: string },
  headers: Record<string, string>,
) {
  const bytes = await storage.get(stored.storageKey);
  if (!bytes) throw notFound("File");
  return new Response(bytes, {
    headers: {
      "content-type": stored.contentType,
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
      "content-disposition": "inline",
      ...headers,
    },
  });
}

/** The same address as the public route, behind the guard: how admins see photos of a draft. */
const photoPreview = (deps: Deps, guard: SessionGuard) =>
  new Elysia().use(guard).get(
    "/api/race/photos/:id",
    async ({ params }) => {
      const { photo } = await findPhoto(deps, params.id);
      return serve(deps, photo, { "cache-control": "private, no-store" });
    },
    admin,
  );

export function filesApi(deps: Deps, guard: SessionGuard) {
  const preview = photoPreview(deps, guard);
  return new Elysia()
    .use(guard)
    .post("/files", ({ body, actor }): Promise<EntryFile> => addFile(deps, actor.id, body), {
      ...signedIn,
      body: z.object({ entryId: Uuid, kind: FileKind, file }),
    })
    .get(
      "/files/:id",
      async ({ params, actor, headers }): Promise<Response> => {
        const found = await ownFile(deps, actor.id, params.id);
        // The browser may keep it, but asks every time, so signing out takes it away.
        const caching = { "cache-control": "private, no-cache", etag: `"${found.id}"` };
        if (headers["if-none-match"] === caching.etag)
          return new Response(null, { status: 304, headers: caching });
        return serve(deps, found, {
          ...caching,
          "content-disposition": inlineAs(found.name, found.contentType),
        });
      },
      { ...signedIn, params: IdParam },
    )
    .delete(
      "/files/:id",
      ({ params, actor }): Promise<{ ok: true }> => removeFile(deps, actor.id, params.id),
      { ...signedIn, params: IdParam },
    )
    .get("/medals", ({ actor }): Promise<Medal[]> => listMedals(deps, actor.id), signedIn)
    .post(
      "/admin/editions/:id/photos",
      ({ params, body, actor }) => addPhoto(deps, actor.id, params.id, body),
      { ...admin, body: RacePhotoUpload.extend({ file }) },
    )
    .delete(
      "/admin/photos/:id",
      ({ params, actor }): Promise<{ ok: true }> => removePhoto(deps, actor.id, params.id),
      admin,
    )
    .get(
      "/photos/:id",
      async ({ params, request }): Promise<Response> => {
        const { photo, listed } = await findPhoto(deps, params.id);
        // Short, so a photo is gone soon after its race is taken down.
        if (listed) return serve(deps, photo, { "cache-control": "public, max-age=300" });
        const shown = await preview.handle(request);
        if (!shown.ok) throw notFound("Photo");
        return shown;
      },
      { params: IdParam },
    );
}

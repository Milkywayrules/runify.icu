import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { entryFile, eventEdition, storageCleanup } from "@runify/db";
import { auditTrail } from "@runify/db/history";
import type { Storage } from "@runify/storage";
import {
  type ApiError,
  type EditionDetail,
  type EntryFile,
  FILE_LIMITS,
  MAX_FILE_BYTES,
  MAX_GALLERY_PHOTOS,
  MAX_RUNNER_BYTES,
  type Medal,
  type RacePhoto,
  type ScheduleEntry,
} from "@runify/validation";
import { asc, eq } from "drizzle-orm";
import { createApp } from "../app";
import { loadEnv } from "../env";
import { addDays, todayInJakarta } from "../lib/dates";
import { runStorageCleanup } from "../modules/race/files/cleanup";
import { adminPath, people, publishedEdition, recorded } from "./fixtures";
import { createHarness } from "./harness";

const h = createHarness();
beforeEach(h.reset);
afterAll(h.close);

const FILES = "/api/race/files";
const NOBODY = "0190a0a0-0000-7000-8000-000000000001";
const today = todayInJakarta();
const raw = (...parts: (string | number[])[]) =>
  Buffer.concat(
    parts.map((p) => (typeof p === "string" ? Buffer.from(p, "latin1") : Buffer.from(p))),
  );
const PNG = raw("\x89PNG\r\n\x1a\n", [1, 2, 3, 0, 255]);
const JPEG = raw("\xff\xd8\xff\xe0", [4, 5, 6]);
const WEBP = raw("RIFF", [9, 0, 0, 0], "WEBPVP8 ");
const PDF = raw("%PDF-1.7\n");

function form(fields: Record<string, string>, bytes?: Uint8Array, name = "scan.png", type = "") {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  if (bytes) data.set("file", new File([Buffer.from(bytes)], name, { type }));
  return data;
}
const upload = (cookie: string, entryId: string, kind: string, bytes = PNG, name?: string) =>
  h.call<EntryFile & ApiError>("POST", FILES, {
    cookie,
    body: form({ entryId, kind }, bytes, name),
  });
const addPhoto = (cookie: string, editionId: string, kind: string, bytes = PNG) =>
  h.call<RacePhoto & ApiError>("POST", adminPath(`/editions/${editionId}/photos`), {
    cookie,
    body: form({ kind, source: "Organiser's site" }, bytes),
  });
const get = (path: string, cookie = "", headers: Record<string, string> = {}) =>
  h.app.handle(new Request(`http://localhost:3100${path}`, { headers: { cookie, ...headers } }));
const bytesOf = async (response: Response) => Buffer.from(await response.arrayBuffer());
const queue = () => h.db.select().from(storageCleanup).orderBy(asc(storageCleanup.dueAt));
const pass = (now?: Date) => runStorageCleanup(h.db, h.storage, now);
const setPublish = (cookie: string, id: string, publishStatus: string) =>
  h.call("PUT", adminPath(`/editions/${id}/publish-status`), { cookie, body: { publishStatus } });

/** A race with the runner's entry on it, and somebody else who is signed in. */
async function scene(startDate = today) {
  const { admin, runner } = await people(h);
  const race = await publishedEdition(h, admin.cookie, { startDate });
  const entry = await save(runner.cookie, race);
  return { admin, runner, race, entry, other: await h.signIn("other@example.com") };
}
async function save(cookie: string, race: EditionDetail) {
  const saved = await h.call<ScheduleEntry>("POST", "/api/race/schedule", {
    cookie,
    body: { categoryRowId: race.rows[0]?.id },
  });
  return saved.body;
}
/** The same app with another storage behind it. */
const appWith = (storage: Partial<Storage>) =>
  createApp({ ...h, storage: { ...h.storage, ...storage } });

describe("who may do what", () => {
  test("a file is only for its owner", async () => {
    const { admin, runner, entry, other } = await scene();
    const made = await upload(runner.cookie, entry.id, "paper", PDF, "waiver.pdf");
    expect(made.status).toBe(200);
    expect(made.body).toMatchObject({
      kind: "paper",
      name: "waiver.pdf",
      contentType: "application/pdf",
      size: PDF.length,
    });
    const { url } = made.body;
    expect(await bytesOf(await get(url, runner.cookie))).toEqual(PDF);

    for (const [cookie, status] of [
      [other.cookie, 404],
      [admin.cookie, 404],
      ["", 401],
    ] as const) {
      expect((await get(url, cookie)).status).toBe(status);
      expect((await h.call("DELETE", url, { cookie })).status).toBe(status);
      expect((await upload(cookie, entry.id, "paper")).status).toBe(status);
    }
    expect((await get(`${FILES}/${NOBODY}`, runner.cookie)).status).toBe(404);
    expect((await get(`${FILES}/..%2f..%2fetc%2fpasswd`, runner.cookie)).status).toBe(400);
    expect(await bytesOf(await get(url, runner.cookie))).toEqual(PDF);
  });

  test("race photos are managed by race admins", async () => {
    const { admin, runner, race } = await scene();
    expect((await addPhoto(runner.cookie, race.id, "gallery")).status).toBe(403);
    expect((await addPhoto("", race.id, "gallery")).status).toBe(401);
    expect((await addPhoto(admin.cookie, NOBODY, "gallery")).status).toBe(404);
    const { body } = await addPhoto(admin.cookie, race.id, "gallery");
    const path = adminPath(`/photos/${body.id}`);
    expect((await h.call("DELETE", path, { cookie: runner.cookie })).status).toBe(403);
    expect((await h.call("DELETE", path)).status).toBe(401);
    expect((await h.call("DELETE", path, { cookie: admin.cookie })).status).toBe(200);
    expect((await h.call("DELETE", path, { cookie: admin.cookie })).status).toBe(404);
    expect((await get(body.url)).status).toBe(404);
  });
});

describe("what is accepted", () => {
  test("the bytes decide the type, not the name or the header", async () => {
    const { runner, entry } = await scene();
    const refused = async (kind: string, bytes: Uint8Array, name: string, type = "") => {
      const answer = await h.call<ApiError>("POST", FILES, {
        cookie: runner.cookie,
        body: form({ entryId: entry.id, kind }, bytes, name, type),
      });
      expect(answer.status).toBe(400);
      expect(answer.body.error.fields?.file).toBeTruthy();
    };
    await refused("paper", raw("<script>alert(1)</script>"), "photo.png", "image/png");
    await refused(
      "paper",
      raw("<svg xmlns='http://www.w3.org/2000/svg'/>"),
      "a.svg",
      "image/svg+xml",
    );
    await refused("paper", raw(" %PDF-1.7"), "late.pdf", "application/pdf");
    await refused("paper", raw(""), "empty.pdf", "application/pdf");
    await refused("medal", PDF, "medal.png", "image/png");
    await refused("photo", PDF, "photo.jpg", "image/jpeg");
    expect(await queue()).toHaveLength(0);

    const odd = await upload(runner.cookie, entry.id, "paper", WEBP, "page.html");
    expect(odd.body.contentType).toBe("image/webp");
    expect((await upload(runner.cookie, entry.id, "certificate", JPEG)).body.contentType).toBe(
      "image/jpeg",
    );
  });

  test("at most 10 MB, and a file must be there", async () => {
    const { runner, entry } = await scene();
    const big = Buffer.alloc(MAX_FILE_BYTES + 1);
    PNG.copy(big);
    const answer = await upload(runner.cookie, entry.id, "paper", big);
    expect(answer.status).toBe(400);
    expect(answer.body.error.fields?.file).toBe("This file is larger than 10 MB");
    expect((await upload(runner.cookie, entry.id, "paper", big.subarray(0, -1))).status).toBe(200);

    for (const body of [
      form({ entryId: entry.id, kind: "paper" }),
      form({ entryId: entry.id, kind: "paper", file: "just text" }),
      { entryId: entry.id, kind: "paper", file: "just text" },
    ]) {
      const none = await h.call<ApiError>("POST", FILES, { cookie: runner.cookie, body });
      expect([none.status, none.body.error.fields?.file]).toEqual([400, "Choose a file"]);
    }
    expect((await upload(runner.cookie, entry.id, "passport")).status).toBe(400);
  });

  test("the name is cleaned", async () => {
    const { runner, entry } = await scene();
    const nameOf = async (name: string) =>
      (await upload(runner.cookie, entry.id, "certificate", PNG, name)).body.name;
    expect(await nameOf("../../etc/passwd.png")).toBe("passwd.png");
    expect(await nameOf("C:\\papers\\bib.png")).toBe("bib.png");
    expect(await nameOf("photo\u202Egpj.exe")).toBe("photogpj.exe");
    expect(await nameOf("a\u0007b\u001b.png")).toBe("ab.png");
    expect(await nameOf("folder/")).toBe("Certificate");
    expect([...(await nameOf("🏅".repeat(300)))]).toHaveLength(120);
  });

  test("papers before the race, memories from race day on", async () => {
    const { runner, entry } = await scene(addDays(today, 1));
    expect((await upload(runner.cookie, entry.id, "paper")).status).toBe(200);
    for (const kind of ["certificate", "medal", "photo"])
      expect((await upload(runner.cookie, entry.id, kind)).status).toBe(409);
  });

  test("no new papers once the race is over, unless it was called off", async () => {
    const { runner, race, entry } = await scene();
    const move = (change: object) =>
      h.db.update(eventEdition).set(change).where(eq(eventEdition.id, race.id));
    const status = async () => (await upload(runner.cookie, entry.id, "paper")).status;
    expect(await status()).toBe(200);
    await move({ startDate: addDays(today, -1) });
    expect(await status()).toBe(409);
    await move({ endDate: today });
    expect(await status()).toBe(200);
    await move({ endDate: null, eventStatus: "cancelled" });
    expect(await status()).toBe(200);
  });

  test("an archived entry still takes files", async () => {
    const { runner, entry } = await scene();
    await h.call("PATCH", `/api/race/schedule/${entry.id}`, {
      cookie: runner.cookie,
      body: { hubVisibility: "archived" },
    });
    expect((await upload(runner.cookie, entry.id, "medal")).status).toBe(200);
  });
});

describe("limits", () => {
  test("two uploads at the same moment cannot pass the limit", async () => {
    const { runner, entry } = await scene();
    for (let i = 1; i < FILE_LIMITS.paper; i++)
      expect((await upload(runner.cookie, entry.id, "paper")).status).toBe(200);
    // Both wait until the other has passed the first check, so only the lock can decide.
    let arrived = 0;
    const both = Promise.withResolvers<void>();
    const app = appWith({
      async put(...args) {
        if (++arrived === 2) both.resolve();
        await both.promise;
        await h.storage.put(...args);
      },
    });
    const answers = await Promise.all(
      [1, 2].map(() =>
        app.handle(
          new Request(`http://localhost:3100${FILES}`, {
            method: "POST",
            headers: { cookie: runner.cookie, origin: "http://localhost:3100" },
            body: form({ entryId: entry.id, kind: "paper" }, PNG),
          }),
        ),
      ),
    );
    expect(answers.map((a) => a.status).sort()).toEqual([200, 409]);
    expect(await queue()).toHaveLength(1);
    expect((await pass()).deleted).toBe(1);

    const full = await upload(runner.cookie, entry.id, "paper");
    expect(full.status).toBe(409);
    expect(await queue()).toHaveLength(0);
    expect((await upload(runner.cookie, entry.id, "photo")).status).toBe(200);
  });

  test("a new certificate or medal replaces the earlier one", async () => {
    const { runner, entry } = await scene();
    const first = await upload(runner.cookie, entry.id, "medal", PNG);
    const second = await upload(runner.cookie, entry.id, "medal", JPEG);
    expect((await get(first.body.url, runner.cookie)).status).toBe(404);
    expect(await bytesOf(await get(second.body.url, runner.cookie))).toEqual(JPEG);
    const hub = await h.call<ScheduleEntry[]>("GET", "/api/race/schedule", runner);
    expect(hub.body[0]?.files.map((f) => f.id)).toEqual([second.body.id]);
    const [old] = await queue();
    expect((await pass()).deleted).toBe(1);
    expect(await h.storage.get(old?.storageKey as string)).toBeNull();
    expect((await get(second.body.url, runner.cookie)).status).toBe(200);
  });

  test("a race has one picture and a limited gallery", async () => {
    const { admin, race } = await scene();
    expect((await addPhoto(admin.cookie, race.id, "picture", PDF)).status).toBe(400);
    const first = await addPhoto(admin.cookie, race.id, "picture");
    const second = await addPhoto(admin.cookie, race.id, "picture", JPEG);
    for (let i = 0; i < MAX_GALLERY_PHOTOS; i++)
      expect((await addPhoto(admin.cookie, race.id, "gallery")).status).toBe(200);
    expect((await addPhoto(admin.cookie, race.id, "gallery")).status).toBe(409);
    expect((await get(first.body.url)).status).toBe(404);
    const shown = await h.call<EditionDetail>("GET", `/api/race/catalog/${race.slug}`);
    expect(shown.body.photos.filter((p) => p.kind === "picture")).toEqual([second.body]);
    expect(shown.body.photos).toHaveLength(MAX_GALLERY_PHOTOS + 1);
  });
});

describe("how files are served", () => {
  test("nothing in a file can run on our origin", async () => {
    const { admin, runner, race, entry } = await scene();
    const name = 'a"; filename=x.html\r\nX-Evil: 1 é🏅.html';
    const mine = await upload(runner.cookie, entry.id, "paper", PNG, name);
    const photo = await addPhoto(admin.cookie, race.id, "gallery");
    for (const response of [await get(mine.body.url, runner.cookie), await get(photo.body.url)]) {
      expect(response.headers.get("content-type")).toBe("image/png");
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(response.headers.get("content-security-policy")).toContain("default-src 'none'");
      expect(response.headers.get("x-evil")).toBeNull();
    }
    const header = (await get(mine.body.url, runner.cookie)).headers.get("content-disposition");
    expect(header).toMatch(
      /^inline; filename="[\w .()-]+\.png"; filename\*=UTF-8''[\w.%~!-]+\.png$/,
    );
  });

  test("the browser asks again every time", async () => {
    const { runner, entry, other } = await scene();
    const { url } = (await upload(runner.cookie, entry.id, "paper")).body;
    const first = await get(url, runner.cookie);
    expect(first.headers.get("cache-control")).toBe("private, no-cache");
    const etag = { "if-none-match": first.headers.get("etag") as string };
    expect((await get(url, runner.cookie, etag)).status).toBe(304);
    expect((await get(url, other.cookie, etag)).status).toBe(404);
    expect((await get(url, "", etag)).status).toBe(401);
  });

  test("bytes that are missing in storage are a 404", async () => {
    const { runner, entry } = await scene();
    const { url } = (await upload(runner.cookie, entry.id, "paper")).body;
    const app = appWith({ get: async () => null });
    const answer = await app.handle(
      new Request(`http://localhost:3100${url}`, { headers: { cookie: runner.cookie } }),
    );
    expect(answer.status).toBe(404);
  });

  test("photos are public only while the race is listed", async () => {
    const { admin, runner, race } = await scene();
    const { url } = (await addPhoto(admin.cookie, race.id, "picture")).body;
    expect((await get(url)).headers.get("cache-control")).toBe("public, max-age=300");

    await setPublish(admin.cookie, race.id, "unpublished");
    for (const cookie of ["", runner.cookie]) expect((await get(url, cookie)).status).toBe(404);
    const preview = await get(url, admin.cookie);
    expect(await bytesOf(preview)).toEqual(PNG);
    expect(preview.headers.get("cache-control")).toBe("private, no-store");
    expect(preview.headers.get("x-content-type-options")).toBe("nosniff");

    await setPublish(admin.cookie, race.id, "published");
    expect((await get(url)).status).toBe(200);
    expect((await get(`/api/race/photos/${NOBODY}`)).status).toBe(404);
  });
});

describe("cleanup", () => {
  test("removing a file queues its bytes, and one pass deletes them", async () => {
    const { runner, entry } = await scene();
    const made = await upload(runner.cookie, entry.id, "paper");
    expect(await queue()).toHaveLength(0);
    expect((await h.call("DELETE", made.body.url, runner)).body).toEqual({ ok: true });
    expect((await h.call("DELETE", made.body.url, runner)).status).toBe(404);
    const key = (await queue())[0]?.storageKey as string;
    expect(await h.storage.get(key)).not.toBeNull();
    // Two processes at once: each key goes exactly once.
    const passes = await Promise.all([pass(), pass()]);
    expect(passes.reduce((n, p) => n + p.deleted, 0)).toBe(1);
    expect(await h.storage.get(key)).toBeNull();
    expect(await queue()).toHaveLength(0);
  });

  test("deleting an entry queues all its files", async () => {
    const { runner, entry } = await scene();
    for (const kind of ["paper", "medal", "photo"]) await upload(runner.cookie, entry.id, kind);
    const path = `/api/race/schedule/${entry.id}`;
    await h.call("PATCH", path, { cookie: runner.cookie, body: { hubVisibility: "archived" } });
    expect((await h.call("DELETE", path, runner)).status).toBe(200);
    expect((await pass()).deleted).toBe(3);
  });

  test("an upload that fails halfway leaves no row and is cleaned up", async () => {
    const { runner, entry } = await scene();
    const keys: string[] = [];
    const send = (storage: Partial<Storage>) =>
      appWith(storage).handle(
        new Request(`http://localhost:3100${FILES}`, {
          method: "POST",
          headers: { cookie: runner.cookie, origin: "http://localhost:3100" },
          body: form({ entryId: entry.id, kind: "paper" }, PNG),
        }),
      );
    const failed = await send({
      async put(key, bytes, type) {
        // What a crash at this point would leave: the key is already known, with time to finish.
        const [waiting] = await queue();
        expect(waiting?.storageKey).toBe(key);
        expect(waiting?.dueAt.getTime()).toBeGreaterThan(Date.now() + 50 * 60_000);
        expect((await pass()).deleted).toBe(0);
        keys.push(key);
        await h.storage.put(key, bytes, type);
        throw new Error("connection lost");
      },
    });
    expect(failed.status).toBe(500);

    // The entry goes away while the bytes are on their way.
    const gone = await send({
      async put(key, bytes, type) {
        keys.push(key);
        await h.storage.put(key, bytes, type);
        const path = `/api/race/schedule/${entry.id}`;
        await h.call("PATCH", path, { cookie: runner.cookie, body: { hubVisibility: "archived" } });
        expect((await h.call("DELETE", path, runner)).status).toBe(200);
      },
    });
    expect(gone.status).toBe(404);
    expect((await pass()).deleted).toBe(2);
    for (const key of keys) expect(await h.storage.get(key)).toBeNull();
  });

  test("an upload that outlives its grace time is refused and cleaned up", async () => {
    const { runner, entry } = await scene();
    const app = appWith({
      async put(key, bytes, type) {
        await pass(new Date(Date.now() + 2 * 60 * 60_000));
        await h.storage.put(key, bytes, type);
      },
    });
    const answer = await app.handle(
      new Request(`http://localhost:3100${FILES}`, {
        method: "POST",
        headers: { cookie: runner.cookie, origin: "http://localhost:3100" },
        body: form({ entryId: entry.id, kind: "paper" }, PNG),
      }),
    );
    expect(answer.status).toBe(409);
    expect((await pass()).deleted).toBe(1);
  });

  test("a key that fails stays and does not stop the others", async () => {
    const at = (seconds: number) => new Date(Date.now() - seconds * 1000);
    await h.db.insert(storageCleanup).values([
      { storageKey: "files/stuck", dueAt: at(30) },
      { storageKey: "files/fine", dueAt: at(20) },
      { storageKey: "files/later", dueAt: at(-60) },
    ]);
    const result = await runStorageCleanup(h.db, {
      ...h.storage,
      async delete(key) {
        if (key === "files/stuck") throw new Error("bucket is down");
      },
    });
    expect(result.deleted).toBe(1);
    expect(result.failures.map((f) => f.key)).toEqual(["files/stuck"]);
    expect((await queue()).map((q) => q.storageKey)).toEqual(["files/stuck", "files/later"]);
    expect((await pass()).deleted).toBe(1);
  });
});

test("a runner's files together have a limit, and replacing one frees its room", async () => {
  const { runner, entry } = await scene();
  const medal = await upload(runner.cookie, entry.id, "medal");
  expect(medal.status).toBe(200);
  await h.db
    .update(entryFile)
    .set({ size: MAX_RUNNER_BYTES })
    .where(eq(entryFile.id, medal.body.id));

  const refused = await upload(runner.cookie, entry.id, "photo");
  expect(refused.status).toBe(409);
  expect(refused.body.error.message).toContain("200 MB");
  // The refused bytes are cleaned up, not left behind.
  expect(await queue()).toHaveLength(1);
  await pass();
  expect(await queue()).toHaveLength(0);

  expect((await upload(runner.cookie, entry.id, "medal")).status).toBe(200);
  expect((await upload(runner.cookie, entry.id, "photo")).status).toBe(200);
});

test("medals: the caller's own, newest race first", async () => {
  const { admin, runner, entry, other } = await scene(addDays(today, -30));
  const newer = await publishedEdition(h, admin.cookie, {
    title: "Newer Run",
    startDate: addDays(today, -2),
  });
  const second = await save(runner.cookie, newer);
  await upload(runner.cookie, entry.id, "photo");
  const oldMedal = await upload(runner.cookie, entry.id, "medal");
  const newMedal = await upload(runner.cookie, second.id, "medal");
  await h.call("PATCH", `/api/race/schedule/${second.id}`, {
    cookie: runner.cookie,
    body: { finishSeconds: 3_600 },
  });
  const medals = await h.call<Medal[]>("GET", "/api/race/medals", runner);
  expect(medals.body).toEqual([
    {
      entryId: second.id,
      editionTitle: "Newer Run",
      rowName: "10K",
      startDate: addDays(today, -2),
      finishSeconds: 3_600,
      url: newMedal.body.url,
    },
    expect.objectContaining({ entryId: entry.id, finishSeconds: null, url: oldMedal.body.url }),
  ]);
  for (const cookie of [other.cookie, admin.cookie])
    expect((await h.call("GET", "/api/race/medals", { cookie })).body).toEqual([]);
  expect((await h.call("GET", "/api/race/medals")).status).toBe(401);
});

test("every photo change is in the audit trail, and savers hear nothing", async () => {
  const { admin, race } = await scene();
  const before = (await recorded(h)).length;
  const first = await addPhoto(admin.cookie, race.id, "picture");
  const second = await addPhoto(admin.cookie, race.id, "picture", JPEG);
  await h.call("DELETE", adminPath(`/photos/${second.body.id}`), admin);
  const trail = await h.db
    .select()
    .from(auditTrail)
    .where(eq(auditTrail.parentId, race.id))
    .orderBy(asc(auditTrail.at), asc(auditTrail.id));
  const photos = trail.filter((r) => r.entityType === "race_photo");
  expect(photos.map((r) => `${r.action} ${r.entityId}`).sort()).toEqual(
    [
      `created ${first.body.id}`,
      `deleted ${first.body.id}`,
      `created ${second.body.id}`,
      `deleted ${second.body.id}`,
    ].sort(),
  );
  expect(photos.every((r) => r.actorId === admin.id)).toBe(true);
  expect(photos[0]?.changes.source).toEqual({ before: null, after: "Organiser's site" });
  expect((await recorded(h)).length).toBe(before);
});

test("bucket settings are all or nothing", () => {
  const base = { ...h.env, SERVER_PORT: "3101" };
  const s3 = {
    S3_ENDPOINT: "https://example.com",
    S3_BUCKET: "b",
    S3_ACCESS_KEY_ID: "id",
    S3_SECRET_ACCESS_KEY: "very-secret",
  };
  expect(loadEnv({ ...base, ...s3, S3_REGION: "" }).S3_REGION).toBe("auto");
  const empty = { S3_ENDPOINT: "", S3_BUCKET: "", S3_ACCESS_KEY_ID: "", S3_SECRET_ACCESS_KEY: "" };
  expect(loadEnv({ ...base, ...empty, STORAGE_DIR: "" })).toMatchObject({
    S3_BUCKET: undefined,
    STORAGE_DIR: ".data/storage",
  });
  const half = () => loadEnv({ ...base, ...s3, S3_BUCKET: "" });
  expect(half).toThrow("S3_BUCKET");
  expect(half).not.toThrow("very-secret");
});

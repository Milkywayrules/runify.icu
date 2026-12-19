import { afterAll, describe, expect, test } from "bun:test";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { diskStorage, type Storage, s3Storage } from "./index";

/** Just enough of S3 for one bucket. */
const objects = new Map<string, { bytes: ArrayBuffer; type: string | null }>();
let broken = false;
const bucket = Bun.serve({
  port: 0,
  async fetch(request) {
    if (!request.headers.get("authorization")?.includes("/auto/s3/aws4_request"))
      return new Response(null, { status: 403 });
    if (broken) return new Response(null, { status: 500 });
    const { pathname } = new URL(request.url);
    const found = objects.get(pathname);
    switch (request.method) {
      case "PUT":
        objects.set(pathname, {
          bytes: await request.arrayBuffer(),
          type: request.headers.get("content-type"),
        });
        return new Response();
      case "DELETE":
        objects.delete(pathname);
        return new Response(null, { status: 204 });
      default:
        return found
          ? new Response(request.method === "HEAD" ? null : found.bytes)
          : new Response("<Error><Code>NoSuchKey</Code><Message>No such key</Message></Error>", {
              status: 404,
              headers: { "content-type": "application/xml" },
            });
    }
  },
});
const root = await mkdtemp(join(tmpdir(), "runify-storage-"));
afterAll(async () => {
  await bucket.stop(true);
  await rm(root, { recursive: true, force: true });
});

const versions: Record<string, Storage> = {
  disk: diskStorage(root),
  s3: s3Storage({
    endpoint: `http://127.0.0.1:${bucket.port}`,
    bucket: "runify",
    accessKeyId: "key",
    secretAccessKey: "secret",
    region: "auto",
  }),
};
const bytesOf = async (blob: Blob | null) => blob && new Uint8Array(await blob.arrayBuffer());

for (const [name, storage] of Object.entries(versions))
  describe(name, () => {
    test("gives back what was put, and replaces it", async () => {
      const big = new Uint8Array(6 * 1024 * 1024).map((_, i) => i % 251);
      await storage.put("files/one", big, "image/png");
      const stored = await bytesOf(await storage.get("files/one"));
      expect(Bun.hash(stored ?? "")).toBe(Bun.hash(big));
      await storage.put("files/one", new Uint8Array([1, 2]), "image/png");
      expect(await bytesOf(await storage.get("files/one"))).toEqual(new Uint8Array([1, 2]));
    });

    test("nothing under the key is null", async () => {
      expect(await storage.get("files/nothing")).toBeNull();
    });

    test("deletes one key, also twice", async () => {
      await storage.put("files/a", new Uint8Array([1]), "image/png");
      await storage.put("files/b", new Uint8Array([2]), "image/png");
      await storage.delete("files/a");
      await storage.delete("files/a");
      expect(await storage.get("files/a")).toBeNull();
      expect(await bytesOf(await storage.get("files/b"))).toEqual(new Uint8Array([2]));
    });

    test("refuses a key that could point elsewhere", async () => {
      for (const key of [
        "",
        ".",
        "..",
        "../out",
        "files/../../out",
        "/etc/passwd",
        "a\0b",
        "a\\..\\b",
      ])
        for (const run of [
          () => storage.put(key, new Uint8Array([1]), "image/png"),
          () => storage.get(key),
          () => storage.delete(key),
        ])
          await expect(run()).rejects.toThrow("Invalid storage key");
    });
  });

test("disk: deleting a key removes a half-written upload too", async () => {
  await writeFile(join(root, "half.part"), "x");
  await versions.disk?.delete("half");
  expect(await readdir(root)).not.toContain("half.part");
});

test("s3: stores the type, and a failing bucket is an error, not a missing file", async () => {
  await versions.s3?.put("files/typed", new Uint8Array([1]), "application/pdf");
  expect(objects.get("/runify/files/typed")?.type).toBe("application/pdf");
  broken = true;
  await expect(versions.s3?.get("files/typed")).rejects.toThrow();
  broken = false;
});

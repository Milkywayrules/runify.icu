import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { S3Client } from "bun";

/** AD-15: the only way to stored files. Features never learn which version is behind it. */
export interface Storage {
  /** Replaces whatever was under the key. */
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  /** Null when nothing is stored under the key. */
  get(key: string): Promise<Blob | null>;
  /** Fine when the key is already gone. */
  delete(key: string): Promise<void>;
}

/** Words separated by slashes. Without dots, no key can point outside the storage root. */
const KEY = /^[\w-]+(\/[\w-]+)*$/;
function checked(key: string): string {
  if (!KEY.test(key)) throw new Error("Invalid storage key");
  return key;
}

/** Files in a folder: the default, and what tests use. */
export function diskStorage(root: string): Storage {
  const pathOf = (key: string) => join(root, checked(key));
  // A fixed name, so deleting the key also removes what a crash left half written.
  const partOf = (path: string) => `${path}.part`;
  return {
    async put(key, bytes) {
      const path = pathOf(key);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(partOf(path), bytes);
      await rename(partOf(path), path);
    },
    async get(key) {
      const file = Bun.file(pathOf(key));
      return (await file.exists()) ? file : null;
    },
    async delete(key) {
      const path = pathOf(key);
      await rm(path, { force: true });
      await rm(partOf(path), { force: true });
    },
  };
}

export interface S3Config {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  /** Cloudflare R2 uses "auto". */
  region: string;
}

/** Any S3-compatible bucket. */
export function s3Storage(config: S3Config): Storage {
  const client = new S3Client(config);
  return {
    async put(key, bytes, contentType) {
      await client.write(checked(key), bytes, { type: contentType });
    },
    async get(key) {
      const file = client.file(checked(key));
      try {
        // Read here: an S3 file inside a Response would redirect the browser to the bucket.
        return new Blob([await file.arrayBuffer()]);
      } catch (error) {
        if ((error as { code?: string }).code === "NoSuchKey") return null;
        throw error;
      }
    },
    async delete(key) {
      await client.delete(checked(key));
    },
  };
}

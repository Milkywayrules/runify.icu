/** AD-15: the only way to stored files. Features never learn which version is behind it. */
export interface Storage {
  /** Replaces whatever was under the key. */
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  /** Null when nothing is stored under the key. */
  get(key: string): Promise<Blob | null>;
  /** Fine when the key is already gone. */
  delete(key: string): Promise<void>;
}

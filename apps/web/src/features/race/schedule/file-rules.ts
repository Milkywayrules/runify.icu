import {
  FILE_LIMITS,
  FILE_TYPES,
  type FileKind,
  IMAGE_TYPES,
  MAX_FILE_BYTES,
} from "@runify/validation";

/** Medals and photos are pictures; papers and certificates may also be a PDF. */
export const typesFor = (kind: FileKind): readonly string[] =>
  kind === "medal" || kind === "photo" ? IMAGE_TYPES : FILE_TYPES;

export const isImage = (file: { contentType: string }) => file.contentType.startsWith("image/");

const megabytes = (bytes: number) => bytes / 1024 / 1024;

/** 340 KB, 1.2 MB */
export const formatSize = (bytes: number) =>
  megabytes(bytes) < 1
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${Number(megabytes(bytes).toFixed(1))} MB`;

export const typeProblem = (type: string, kind: FileKind) =>
  typesFor(kind).includes(type)
    ? null
    : kind === "medal" || kind === "photo"
      ? "Not a JPEG, PNG or WebP picture"
      : "Not a PDF, JPEG, PNG or WebP file";

export const sizeProblem = (size: number) =>
  size > MAX_FILE_BYTES
    ? `Larger than ${megabytes(MAX_FILE_BYTES)} MB (${formatSize(size)})`
    : size === 0
      ? "This file is empty"
      : null;

/** How many more files fit. A kind with room for one is replaced, so it always fits. */
export const roomFor = (files: { kind: FileKind }[], kind: FileKind) =>
  FILE_LIMITS[kind] === 1
    ? 1
    : Math.max(0, FILE_LIMITS[kind] - files.filter((file) => file.kind === kind).length);

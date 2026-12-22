import { type FileKind, MAX_FILE_BYTES } from "@runify/validation";
import { assertNoProblems } from "../../../lib/errors";

const NAMES: Record<string, { label: string; extension: RegExp; suffix: string }> = {
  "image/jpeg": { label: "JPEG", extension: /\.jpe?g$/i, suffix: ".jpg" },
  "image/png": { label: "PNG", extension: /\.png$/i, suffix: ".png" },
  "image/webp": { label: "WebP", extension: /\.webp$/i, suffix: ".webp" },
  "application/pdf": { label: "PDF", extension: /\.pdf$/i, suffix: ".pdf" },
};

/** The type by the first bytes. The name and the type the browser sends are not trusted. */
export function typeOf(bytes: Uint8Array): string | null {
  const text = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (text(0, 5) === "%PDF-") return "application/pdf";
  if (text(0, 3) === "\xff\xd8\xff") return "image/jpeg";
  if (text(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "image/webp";
  return null;
}

export interface CheckedFile {
  bytes: Uint8Array;
  contentType: string;
}

export async function checkFile(file: File, allowed: readonly string[]): Promise<CheckedFile> {
  const refuse = (message: string) => assertNoProblems({ file: message });
  if (file.size === 0) refuse("This file is empty");
  if (file.size > MAX_FILE_BYTES)
    refuse(`This file is larger than ${MAX_FILE_BYTES / 1024 / 1024} MB`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = typeOf(bytes);
  if (!contentType || !allowed.includes(contentType)) {
    const labels = allowed.map((type) => NAMES[type]?.label).join(", ");
    refuse(`This type of file cannot be used. Choose one of: ${labels}`);
  }
  return { bytes, contentType: contentType as string };
}

const FALLBACK: Record<FileKind, string> = {
  paper: "Race paper",
  certificate: "Certificate",
  medal: "Medal",
  photo: "Photo",
};

export function cleanName(name: string, kind: FileKind): string {
  const last = name.toWellFormed().split(/[/\\]/).at(-1) ?? "";
  // Cf holds the marks that can make "gpj.exe" read as "exe.jpg".
  const plain = last.replace(/[\p{Cc}\p{Cf}]/gu, "").trim();
  return [...plain].slice(0, 120).join("").trim() || FALLBACK[kind];
}

/** Content-Disposition for a name from a user. The saved file always gets the ending of its real type. */
export function inlineAs(name: string, contentType: string): string {
  const { extension, suffix } = NAMES[contentType] ?? { extension: /$/, suffix: "" };
  const full = extension.test(name) ? name : name + suffix;
  const ascii = full.replace(/[^\w .()-]/g, "_");
  const encoded = encodeURIComponent(full).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `inline; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

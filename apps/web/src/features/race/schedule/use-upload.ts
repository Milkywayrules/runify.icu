import { type EntryFile, FILE_LIMITS, type FileKind, type ScheduleEntry } from "@runify/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, RequestError, unwrap } from "@/lib/api";
import { shrinkImage } from "@/lib/shrink-image";
import { roomFor, sizeProblem, typeProblem } from "./file-rules";
import { scheduleKey } from "./keys";
import { sayError } from "./notify";
import { changeFiles } from "./use-entries";

export interface UploadProblem {
  name: string;
  message: string;
}

/**
 * The file to send, or a thrown message. Every picture is written anew, which takes out the place
 * where it was made, so a picture that could not be rewritten is refused.
 */
async function prepare(file: File, kind: FileKind): Promise<File> {
  const wrongType = typeProblem(file.type, kind);
  if (wrongType) throw new Error(wrongType);
  let ready = file;
  if (file.type.startsWith("image/")) {
    ready = await shrinkImage(file);
    if (ready === file) throw new Error("This picture could not be read");
  } else if ((await file.slice(0, 5).text()) !== "%PDF-") throw new Error("This is not a PDF file");
  const wrongSize = sizeProblem(ready.size);
  if (wrongSize) throw new Error(wrongSize);
  return ready;
}

const messageOf = (error: unknown) =>
  (error instanceof RequestError && error.fields.file) ||
  (error instanceof Error ? error.message : "Try again");

/** Sends files one after another. A file that fails does not stop the others. */
export function useUpload(entry: Pick<ScheduleEntry, "id" | "files">, kind: FileKind) {
  const client = useQueryClient();
  const [busy, setBusy] = useState<{ name: string; number: number; total: number } | null>(null);
  const [problems, setProblems] = useState<UploadProblem[]>([]);

  /** Returns true when every file was added. */
  async function upload(files: File[]): Promise<boolean> {
    if (files.length === 0 || busy) return false;
    const found: UploadProblem[] = [];
    let room = roomFor(entry.files, kind);
    setProblems([]);
    for (const [index, file] of files.entries()) {
      setBusy({ name: file.name, number: index + 1, total: files.length });
      try {
        if (room === 0) throw new Error(`No room left: ${FILE_LIMITS[kind]} is the most`);
        const ready = await prepare(file, kind);
        await client.cancelQueries({ queryKey: scheduleKey });
        const saved = await unwrap(api.race.files.post({ entryId: entry.id, kind, file: ready }));
        room--;
        changeFiles(client, entry.id, (all) => [
          ...(FILE_LIMITS[kind] === 1 ? all.filter((f) => f.kind !== kind) : all),
          saved,
        ]);
      } catch (error) {
        found.push({ name: file.name, message: messageOf(error) });
      }
    }
    setBusy(null);
    setProblems(found);
    client.invalidateQueries({ queryKey: scheduleKey });
    return found.length === 0;
  }
  return { upload, busy, problems };
}

export function useRemoveFile(entryId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (file: EntryFile) => {
      await client.cancelQueries({ queryKey: scheduleKey });
      return unwrap(api.race.files({ id: file.id }).delete());
    },
    onSuccess: (_, file) =>
      changeFiles(client, entryId, (files) => files.filter((f) => f.id !== file.id)),
    onError: sayError,
    onSettled: () => client.invalidateQueries({ queryKey: scheduleKey }),
  });
}

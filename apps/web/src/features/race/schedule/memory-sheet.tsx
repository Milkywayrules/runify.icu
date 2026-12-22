import { Button, Stack, Text, Textarea, TextInput } from "@mantine/core";
import { type ScheduleEntry, UpdateEntry } from "@runify/validation";
import { type FormEvent, useId, useState } from "react";
import { Sheet } from "@/components/sheet";
import { RequestError } from "@/lib/api";
import { toAddress } from "./after-race";
import { roomFor } from "./file-rules";
import { say } from "./notify";
import { UploadButton } from "./upload-button";
import { useUpdateEntry } from "./use-entries";
import { useUpload } from "./use-upload";

type TextKind = "story" | "resultsUrl" | "photosUrl";
type FileMemory = "certificate" | "medal" | "photo";
export type MemoryKind = TextKind | FileMemory;

const TITLES: Record<MemoryKind, string> = {
  story: "Your story",
  resultsUrl: "Official results",
  photosUrl: "Photo album",
  certificate: "Certificate",
  medal: "Medal",
  photo: "Photos",
};
export const isText = (kind: MemoryKind): kind is TextKind =>
  kind === "story" || kind === "resultsUrl" || kind === "photosUrl";

interface Props {
  entry: ScheduleEntry;
  /** Null when closed. */
  kind: MemoryKind | null;
  onClose: () => void;
}

/** Adds or changes one memory. */
export function MemorySheet({ entry, kind, onClose }: Props) {
  const formId = useId();
  // The sheet keeps its content while it slides away.
  const [last, setLast] = useState<MemoryKind>("story");
  if (kind && kind !== last) setLast(kind);
  const current = kind ?? last;
  const [pending, setPending] = useState(false);
  return (
    <Sheet
      opened={kind !== null}
      onClose={onClose}
      title={TITLES[current]}
      footer={
        isText(current) && (
          <Button type="submit" form={formId} fullWidth loading={pending}>
            Save
          </Button>
        )
      }
    >
      {isText(current) ? (
        <TextForm
          key={current}
          entry={entry}
          kind={current}
          formId={formId}
          onPending={setPending}
          onDone={onClose}
        />
      ) : (
        <FileForm key={current} entry={entry} kind={current} onDone={onClose} />
      )}
    </Sheet>
  );
}

interface TextFormProps {
  entry: ScheduleEntry;
  kind: TextKind;
  formId: string;
  onPending: (pending: boolean) => void;
  onDone: () => void;
}
function TextForm({ entry, kind, formId, onPending, onDone }: TextFormProps) {
  const update = useUpdateEntry(entry.id, { quiet: true });
  const [text, setText] = useState(entry[kind] ?? "");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const patch = { [kind]: kind === "story" ? text.trim() || null : toAddress(text) };
    const problem = UpdateEntry.safeParse(patch).error?.issues[0];
    if (problem) return setError(kind === "story" ? problem.message : "This is not a web address");
    setError(null);
    onPending(true);
    try {
      await update.mutateAsync(patch);
      say("Saved.");
      onDone();
    } catch (failed) {
      if (failed instanceof RequestError) setError(failed.fields[kind] ?? failed.message);
    } finally {
      onPending(false);
    }
  }
  const field = { value: text, error, "data-autofocus": true };
  return (
    <form id={formId} onSubmit={submit} noValidate>
      {kind === "story" ? (
        <Textarea
          {...field}
          label="How was it?"
          description="Only you can see this."
          autosize
          minRows={5}
          maxRows={14}
          maxLength={2_000}
          onChange={(event) => setText(event.currentTarget.value)}
        />
      ) : (
        <TextInput
          {...field}
          label={kind === "resultsUrl" ? "Link to your official result" : "Link to the photo album"}
          description={entry[kind] ? "Empty the field to remove the link." : undefined}
          type="url"
          inputMode="url"
          autoComplete="off"
          onChange={(event) => setText(event.currentTarget.value)}
        />
      )}
    </form>
  );
}

const FILE_TEXT: Record<FileMemory, { text: string; button: string }> = {
  certificate: { text: "A PDF or a picture, up to 10 MB.", button: "Choose a file" },
  medal: {
    text: "One picture of your medal. It also goes on your medal wall.",
    button: "Choose a picture",
  },
  photo: { text: "Up to 10 photos of this race.", button: "Choose photos" },
};
interface FileFormProps {
  entry: ScheduleEntry;
  kind: FileMemory;
  onDone: () => void;
}
function FileForm({ entry, kind, onDone }: FileFormProps) {
  const upload = useUpload(entry, kind);
  const { text, button } = FILE_TEXT[kind];
  const room = roomFor(entry.files, kind);
  const has = entry.files.some((file) => file.kind === kind);
  return (
    <Stack gap="sm">
      <Text>
        {text}
        {has &&
          (kind === "photo"
            ? ` Room for ${room} more.`
            : " The new one takes the place of the one you have.")}
      </Text>
      <UploadButton
        {...upload}
        kind={kind}
        label={button}
        multiple={kind === "photo"}
        disabled={room === 0}
        onDone={() => {
          say("Added.");
          onDone();
        }}
      />
    </Stack>
  );
}

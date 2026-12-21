import { Button, Switch, Text, Title } from "@mantine/core";
import { type EntryFile, FILE_LIMITS, type ScheduleEntry } from "@runify/validation";
import { AskCard } from "@/components/ask-card";
import { IconLabel } from "@/components/icon-label";
import { MEANING } from "@/components/meanings";
import { useToday } from "@/components/use-today";
import { daysRace, isOver, papersFate, papersWait } from "./after-race";
import { confirmDelete } from "./confirm-delete";
import { formatSize, roomFor } from "./file-rules";
import classes from "./my-stuff.module.css";
import { UploadButton } from "./upload-button";
import { useUpdateEntry } from "./use-entries";
import { useRemoveFile, useUpload } from "./use-upload";

const TYPE_LABELS: Record<string, string> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPEG",
  "image/png": "PNG",
  "image/webp": "WebP",
};

/**
 * Race papers: the private files a runner needs until the race is over. After it nothing can be
 * added, and the one question left is whether to keep them.
 */
export function EntryFiles({ entry }: { entry: ScheduleEntry }) {
  const today = useToday();
  const update = useUpdateEntry(entry.id);
  const remove = useRemoveFile(entry.id);
  const upload = useUpload(entry, "paper");
  const papers = entry.files.filter((file) => file.kind === "paper");
  const room = roomFor(entry.files, "paper");
  const fate = today && papersFate(entry, today);
  const over = isOver(daysRace(entry), today);
  if (over && papers.length === 0) return null;

  const askDelete = (file: EntryFile) =>
    confirmDelete("Delete this file?", `${file.name} will be gone for good.`, "Delete file", () =>
      remove.mutate(file),
    );

  const askDeleteAll = () =>
    confirmDelete(
      papers.length === 1 ? "Delete this paper?" : `Delete all ${papers.length} papers?`,
      "They will be gone for good. Your memories stay.",
      "Delete papers",
      async () => {
        // One that fails says so itself and stays in the list.
        for (const file of papers) await remove.mutateAsync(file).catch(() => {});
      },
    );

  return (
    <div className={classes.part}>
      {fate && papersWait(entry, today) && (
        <AskCard
          title="Keep your race papers?"
          actions={[
            {
              label: "Keep my files",
              onClick: () => update.mutate({ keepFiles: true }),
              disabled: update.isPending,
            },
            { label: "Delete them now", onClick: askDeleteAll, disabled: remove.isPending },
          ]}
        >
          {fate.text}
        </AskCard>
      )}
      <div>
        <Title order={4}>
          <IconLabel icon={MEANING.papers}>Race papers</IconLabel>
        </Title>
        <Text size="sm" c="dimmed">
          {over
            ? "Only you can open them."
            : "Invoice, registration email, signed letter. Only you can open them."}
        </Text>
      </div>
      {papers.length > 0 && (
        <ul className={classes.files} aria-label="Race papers">
          {papers.map((file) => (
            <li key={file.id}>
              <a href={file.url} target="_blank" rel="noopener" className={classes.file}>
                <span>{file.name}</span>
                <Text span size="sm" c="dimmed">
                  {TYPE_LABELS[file.contentType]}, {formatSize(file.size)}
                </Text>
              </a>
              <Button
                variant="subtle"
                color="red"
                px="sm"
                flex="none"
                aria-label={`Delete ${file.name}`}
                disabled={remove.isPending && remove.variables.id === file.id}
                onClick={() => askDelete(file)}
              >
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
      {!over && (
        <>
          <UploadButton
            {...upload}
            kind="paper"
            label="Add files"
            variant="light"
            multiple
            disabled={room === 0}
          />
          <Text size="sm" c="dimmed">
            {room === 0
              ? `${FILE_LIMITS.paper} files is the most. Delete one to add another.`
              : `PDF, JPEG, PNG or WebP, up to 10 MB each. Room for ${room}${papers.length > 0 ? " more" : ""}.`}
          </Text>
        </>
      )}
      {fate && !papersWait(entry, today) && (
        <>
          {!fate.kept && (
            <Switch
              label="Keep my files"
              styles={{ body: { alignItems: "center" }, label: { paddingBlock: 11 } }}
              checked={entry.keepFiles}
              disabled={update.isPending}
              onChange={(event) => update.mutate({ keepFiles: event.currentTarget.checked })}
            />
          )}
          <Text size="sm">{fate.text}</Text>
        </>
      )}
    </div>
  );
}

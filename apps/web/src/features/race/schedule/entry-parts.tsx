import { Button, Group, Text } from "@mantine/core";
import type { ScheduleEntry } from "@runify/validation";
import { useToday } from "@/components/use-today";
import { daysRace, isOver, papersWait } from "./after-race";
import { confirmDelete } from "./confirm-delete";
import { EntryFiles } from "./entry-files";
import { EntryNotes } from "./entry-notes";
import { EntryPriority, EntryStatus } from "./entry-status";
import { FinishTime } from "./finish-time";
import { Memories } from "./memories";
import classes from "./my-stuff.module.css";
import { say, sayWithUndo } from "./notify";
import { useDeleteEntry, useUpdateEntry } from "./use-entries";

/**
 * Everything the runner keeps for one entry. The papers come first while the race is ahead and
 * while their question waits for an answer; after that they are the least important part.
 */
export function EntryParts({ entry, showStamp }: { entry: ScheduleEntry; showStamp?: boolean }) {
  const today = useToday();
  const papersFirst = !isOver(daysRace(entry), today) || papersWait(entry, today);
  return (
    <div className={classes.parts}>
      {papersFirst && <EntryFiles entry={entry} />}
      <FinishTime entry={entry} showStamp={showStamp} />
      <div className={classes.part}>
        <div className={classes.pair}>
          <EntryStatus entry={entry} />
          <EntryPriority entry={entry} />
        </div>
      </div>
      <Memories entry={entry} />
      <div className={classes.part}>
        <EntryNotes entry={entry} />
      </div>
      {!papersFirst && <EntryFiles entry={entry} />}
      <ArchiveActions entry={entry} />
    </div>
  );
}

export function ArchiveActions({ entry }: { entry: ScheduleEntry }) {
  const update = useUpdateEntry(entry.id);
  const remove = useDeleteEntry(entry.id);
  const restore = () => update.mutate({ hubVisibility: "active" });
  // These take this part off the screen, and callbacks given to `mutate` go with it. Errors are
  // shown by the hooks.
  const archive = () =>
    update
      .mutateAsync({ hubVisibility: "archived" })
      .then(() => sayWithUndo(`${entry.edition.title} is archived.`, restore))
      .catch(() => {});
  const deleteForGood = () =>
    remove
      .mutateAsync()
      .then(() => say("Deleted from My races."))
      .catch(() => {});

  if (entry.hubVisibility === "active")
    return (
      <div className={classes.part}>
        <Text size="sm" c="dimmed">
          Done with this race? Archiving hides it and stops its messages. Nothing is deleted, and
          you can bring it back any time.
        </Text>
        <Button variant="default" w="fit-content" loading={update.isPending} onClick={archive}>
          Archive
        </Button>
      </div>
    );

  const files = entry.files.length;
  const gone =
    files > 0
      ? `your notes, finish time and ${files === 1 ? "1 file" : `${files} files`}`
      : "your notes and finish time";
  const askDelete = () =>
    confirmDelete(
      "Delete from My races?",
      `${entry.edition.title}, ${entry.row.name}: ${gone} will be gone for good.`,
      "Delete for good",
      deleteForGood,
    );
  return (
    <div className={classes.part}>
      <Text>In your archive: hidden, with no messages. Everything in it is still here.</Text>
      <Group gap="xs">
        <Button variant="light" loading={update.isPending} onClick={restore}>
          Bring it back
        </Button>
        <Button variant="subtle" color="red" loading={remove.isPending} onClick={askDelete}>
          Delete
        </Button>
      </Group>
    </div>
  );
}

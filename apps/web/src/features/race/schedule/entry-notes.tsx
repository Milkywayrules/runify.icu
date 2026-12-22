import { Group, Text, Textarea } from "@mantine/core";
import type { ScheduleEntry } from "@runify/validation";
import { useEffect, useRef, useState } from "react";
import { useUpdateEntry } from "./use-entries";

/** Private notes. They save when the runner leaves the field, also by closing the sheet. */
export function EntryNotes({ entry }: { entry: ScheduleEntry }) {
  const update = useUpdateEntry(entry.id, { quiet: true });
  const [draft, setDraft] = useState<string | null>(null);

  function save() {
    if (draft === null) return;
    if (draft.trim() === (entry.notes ?? "")) return setDraft(null);
    update.mutate(
      { notes: draft },
      { onSuccess: () => setDraft((now) => (now === draft ? null : now)) },
    );
  }
  const latest = useRef(save);
  useEffect(() => {
    latest.current = save;
  });
  useEffect(() => () => latest.current(), []);

  return (
    <div>
      <Textarea
        label="My notes"
        placeholder="Pace, gels, where to park"
        autosize
        minRows={2}
        maxRows={10}
        maxLength={2_000}
        value={draft ?? entry.notes ?? ""}
        onChange={(event) => setDraft(event.currentTarget.value)}
        onBlur={save}
        error={update.error && `Not saved. ${update.error.message}`}
      />
      <Group justify="space-between" mt={4}>
        <Text size="sm" c="dimmed">
          Only you can see this.
        </Text>
        <Text size="sm" c="dimmed" role="status">
          {update.isPending ? "Saving" : update.isSuccess && draft === null ? "Saved" : ""}
        </Text>
      </Group>
    </div>
  );
}

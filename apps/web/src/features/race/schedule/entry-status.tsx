import { Select } from "@mantine/core";
import {
  PRIORITIES,
  Priority,
  RUNNER_STATUSES,
  RunnerStatus,
  type ScheduleEntry,
} from "@runify/validation";
import { formatFinishTime, RUNNER_STATUS_LABELS } from "@/lib/format";
import { sayWithUndo } from "./notify";
import { useUpdateEntry } from "./use-entries";

const STATUSES = RUNNER_STATUSES.map((value) => ({ value, label: RUNNER_STATUS_LABELS[value] }));
const PRIORITY_LABELS: Record<Priority, string> = {
  A: "A, my main race",
  B: "B, important but not the main one",
  C: "C, for fun or training",
};

export function EntryStatus({ entry }: { entry: ScheduleEntry }) {
  const update = useUpdateEntry(entry.id);
  function change(value: string | null) {
    const { data: runnerStatus } = RunnerStatus.safeParse(value);
    if (!runnerStatus || runnerStatus === entry.runnerStatus) return;
    const { finishSeconds } = entry;
    update.mutate(
      { runnerStatus },
      {
        onSuccess: () => {
          if (finishSeconds !== null && runnerStatus !== "completed")
            sayWithUndo(`Your time ${formatFinishTime(finishSeconds)} was removed.`, () =>
              update.mutate({ finishSeconds }),
            );
        },
      },
    );
  }
  return (
    <Select
      label="Status"
      allowDeselect={false}
      data={STATUSES}
      value={(update.isPending && update.variables.runnerStatus) || entry.runnerStatus}
      disabled={update.isPending}
      onChange={change}
    />
  );
}

export function EntryPriority({ entry }: { entry: ScheduleEntry }) {
  const update = useUpdateEntry(entry.id);
  return (
    <Select
      label="Priority"
      description="How much this race matters to you this season"
      placeholder="Not set"
      clearable
      data={PRIORITIES.map((value) => ({ value, label: PRIORITY_LABELS[value] }))}
      value={entry.priority}
      disabled={update.isPending}
      onChange={(value) => update.mutate({ priority: Priority.safeParse(value).data ?? null })}
    />
  );
}

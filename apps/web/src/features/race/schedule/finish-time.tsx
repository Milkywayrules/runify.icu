import { Button, Group, Text, TextInput } from "@mantine/core";
import type { ScheduleEntry } from "@runify/validation";
import { type FormEvent, useState } from "react";
import { StampedBanner } from "@/components/stamp";
import { useToday } from "@/components/use-today";
import { formatFinishTime, parseFinishTime } from "@/lib/format";
import { daysRace, isRaceDayOrLater, stampOf, typeTime } from "./after-race";
import classes from "./my-stuff.module.css";
import { sayWithUndo } from "./notify";
import { useUpdateEntry } from "./use-entries";

interface Props {
  entry: ScheduleEntry;
  /** Off when the page already shows this stamp on its own banner. */
  showStamp?: boolean;
}

/** From race day on: the time, and the stamp it earns. Nothing for a race that was not finished. */
export function FinishTime({ entry, showStamp = true }: Props) {
  const today = useToday();
  const update = useUpdateEntry(entry.id);
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [land, setLand] = useState(false);
  const { finishSeconds } = entry;
  const stamp = stampOf(entry);

  const raced =
    isRaceDayOrLater(daysRace(entry), today) &&
    entry.runnerStatus !== "dnf" &&
    entry.runnerStatus !== "skipped";
  if (!stamp && !raced) return null;

  const edit = (value: string | null) => {
    setText(value);
    setError(null);
  };
  function submit(event: FormEvent) {
    event.preventDefault();
    const seconds = parseFinishTime(text ?? "");
    if (seconds === null) return setError("Write it as hours, minutes and seconds, like 2:08:41");
    if (seconds === finishSeconds) return edit(null);
    setError(null);
    setLand(true);
    update.mutate({ finishSeconds: seconds }, { onSuccess: () => edit(null) });
  }
  function remove() {
    setLand(false);
    update.mutate(
      { finishSeconds: null },
      {
        onSuccess: () =>
          sayWithUndo("Finish time removed.", () => update.mutate({ finishSeconds })),
      },
    );
  }

  if (!stamp || text !== null)
    return (
      <form onSubmit={submit} className={classes.part}>
        <TextInput
          label="Your finish time"
          description="Hours, minutes and seconds"
          placeholder="2:08:41"
          inputMode="numeric"
          autoComplete="off"
          value={text ?? ""}
          onChange={(event) => setText(typeTime(event.currentTarget.value))}
          error={error}
        />
        <Group gap="xs">
          <Button type="submit" loading={update.isPending}>
            Stamp it
          </Button>
          {stamp && (
            <Button variant="subtle" onClick={() => edit(null)} disabled={update.isPending}>
              Keep {formatFinishTime(stamp.finishTime)}
            </Button>
          )}
        </Group>
      </form>
    );

  return (
    <div className={classes.part}>
      {showStamp && <StampedBanner key={stamp.finishTime} {...stamp} land={land} />}
      <Group justify="space-between" gap="xs">
        <Text>
          Finished in <strong>{formatFinishTime(stamp.finishTime)}</strong>
        </Text>
        <Group gap={0}>
          <Button
            variant="subtle"
            px="sm"
            aria-label="Change finish time"
            disabled={update.isPending}
            onClick={() => edit(formatFinishTime(stamp.finishTime))}
          >
            Change
          </Button>
          <Button
            variant="subtle"
            px="sm"
            aria-label="Remove finish time"
            disabled={update.isPending}
            onClick={remove}
          >
            Remove
          </Button>
        </Group>
      </Group>
    </div>
  );
}

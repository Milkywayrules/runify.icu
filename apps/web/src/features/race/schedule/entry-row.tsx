import { Anchor, Button, Group, Select, Stack, Text, Textarea } from "@mantine/core";
import { useForm } from "@mantine/form";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import {
  PRIORITIES,
  Priority,
  RUNNER_STATUSES,
  RunnerStatus,
  type ScheduleEntry,
  UpdateEntry,
} from "@runify/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { Legs } from "@/components/legs";
import { RaceBadges } from "@/components/race-badges";
import { RaceDate } from "@/components/race-date";
import { api, RequestError, unwrap } from "@/lib/api";
import {
  formatDates,
  formatDistance,
  formatFee,
  formatPlace,
  RUNNER_STATUS_LABELS,
} from "@/lib/format";
import { FLARE_TEXT } from "@/lib/theme";
import { scheduleKey } from "./keys";
import classes from "./season.module.css";

const notesSchema = UpdateEntry.pick({ notes: true });

function racePackText(e: ScheduleEntry["edition"]): string | null {
  const when = e.racePackStartsOn
    ? e.racePackEndsOn && e.racePackEndsOn !== e.racePackStartsOn
      ? formatDates(e.racePackStartsOn, e.racePackEndsOn)
      : dayjs(e.racePackStartsOn).format("D MMM YYYY")
    : null;
  const parts = [when, e.racePackVenue].filter(Boolean);
  return parts.length > 0 ? `Race pack: ${parts.join(", ")}` : null;
}

interface Props {
  entry: ScheduleEntry;
  /** Days until registration closes, when it closes soon and is still planned. */
  closesInDays: number | null;
}

export function EntryRow({ entry, closesInDays }: Props) {
  const queryClient = useQueryClient();
  const [editingNotes, setEditingNotes] = useState(false);
  const { edition, row } = entry;
  const archived = entry.hubVisibility === "archived";

  const update = useMutation({
    mutationFn: (patch: UpdateEntry) => unwrap(api.race.schedule({ id: entry.id }).patch(patch)),
    onError: (error) => notifications.show({ message: error.message, color: "red" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: scheduleKey }),
  });
  const remove = useMutation({
    mutationFn: () => unwrap(api.race.schedule({ id: entry.id }).delete()),
    onSuccess: () => notifications.show({ message: "Removed from your season.", color: "course" }),
    onError: (error) => notifications.show({ message: error.message, color: "red" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: scheduleKey }),
  });
  const notes = useForm({
    initialValues: { notes: entry.notes ?? "" },
    validate: {
      notes: (value) =>
        notesSchema.safeParse({ notes: value }).success
          ? null
          : "Notes can be up to 2,000 characters",
    },
  });

  const place = formatPlace(edition);
  const distance = row.distanceMeters ? formatDistance(row.distanceMeters) : null;
  const fee = formatFee(row);
  const closes = edition.registrationClosesOn;
  const registration =
    entry.runnerStatus === "planned" && edition.eventStatus !== "cancelled" && closes
      ? closesInDays !== null
        ? {
            text: `Registration closes ${closesInDays === 0 ? "today" : closesInDays === 1 ? "tomorrow" : `in ${closesInDays} days`}, ${dayjs(closes).format("D MMM")}`,
            soon: true,
          }
        : { text: `Registration closes ${dayjs(closes).format("D MMM YYYY")}`, soon: false }
      : null;
  const racePack = racePackText(edition);

  const confirmDelete = () =>
    modals.openConfirmModal({
      title: "Delete this entry",
      children: (
        <Text size="sm">
          {`${edition.title}, ${row.name}`} and your notes will be removed from your season. The
          race stays in the catalog and you can add it again later.
        </Text>
      ),
      labels: { confirm: "Delete entry", cancel: "Keep it" },
      confirmProps: { color: "red" },
      onConfirm: () => remove.mutate(),
    });

  function saveNotes(values: typeof notes.values) {
    update.mutate(
      { notes: values.notes },
      {
        onSuccess: () => setEditingNotes(false),
        onError: (error) => error instanceof RequestError && notes.setErrors(error.fields),
      },
    );
  }

  const busy = update.isPending || remove.isPending;
  const title = (
    <Text fw={700} fz={24} lh={1.1} ff="var(--display)" style={{ overflowWrap: "anywhere" }}>
      {edition.title}
    </Text>
  );

  return (
    <Group wrap="nowrap" align="flex-start" gap="md" py="sm">
      <RaceDate
        startDate={edition.startDate}
        endDate={edition.endDate}
        eventStatus={edition.eventStatus}
      />
      <Stack gap={6} miw={0} style={{ flex: 1 }}>
        {entry.listed ? (
          <Anchor
            component={Link}
            href={`/races/${edition.slug}`}
            fw={700}
            fz={24}
            lh={1.1}
            ff="var(--display)"
            c="var(--mantine-color-text)"
            style={{ overflowWrap: "anywhere" }}
          >
            {edition.title}
          </Anchor>
        ) : (
          title
        )}
        <Text fw={600}>
          {row.legs.length > 0 ? row.name : [row.name, distance].filter(Boolean).join(" · ")}
        </Text>
        {row.legs.length > 0 && <Legs legs={row.legs} />}
        <RaceBadges sport={edition.sport} eventStatus={edition.eventStatus} listed={entry.listed} />
        <Text size="sm" c="dimmed">
          {[place, fee].filter(Boolean).join(" · ") || "Place and fee to be announced"}
        </Text>
        {registration && (
          <Text
            size="sm"
            c={registration.soon ? FLARE_TEXT : "dimmed"}
            fw={registration.soon ? 650 : 400}
          >
            {registration.text}
          </Text>
        )}
        {racePack && (
          <Text size="sm" c="dimmed">
            {racePack}
          </Text>
        )}
        {!entry.listed && (
          <Text size="sm" c="dimmed">
            This race is no longer listed, so its page is gone. Your entry and notes stay here.
          </Text>
        )}

        <div className={classes.controls}>
          <Select
            label="Status"
            size="xs"
            allowDeselect={false}
            disabled={busy}
            data={RUNNER_STATUSES.map((value) => ({ value, label: RUNNER_STATUS_LABELS[value] }))}
            value={entry.runnerStatus}
            onChange={(value) => {
              const runnerStatus = RunnerStatus.safeParse(value);
              if (runnerStatus.success) update.mutate({ runnerStatus: runnerStatus.data });
            }}
          />
          <Select
            label="Priority"
            size="xs"
            clearable
            placeholder="None"
            disabled={busy}
            data={PRIORITIES.map((value) => ({ value, label: `Priority ${value}` }))}
            value={entry.priority}
            onChange={(value) =>
              update.mutate({ priority: Priority.safeParse(value).data ?? null })
            }
          />
        </div>

        {editingNotes ? (
          <form onSubmit={notes.onSubmit(saveNotes)}>
            <Stack gap="xs" maw={480}>
              <Textarea
                label="Notes"
                autosize
                minRows={2}
                maxRows={6}
                {...notes.getInputProps("notes")}
              />
              <Group gap="xs">
                <Button type="submit" size="xs" loading={update.isPending}>
                  Save notes
                </Button>
                <Button
                  size="xs"
                  variant="default"
                  disabled={update.isPending}
                  onClick={() => {
                    notes.reset();
                    setEditingNotes(false);
                  }}
                >
                  Cancel
                </Button>
              </Group>
            </Stack>
          </form>
        ) : (
          entry.notes && (
            <Text size="sm" style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
              <Text span c="dimmed">
                Notes:{" "}
              </Text>
              {entry.notes}
            </Text>
          )
        )}

        <Group gap="xs">
          {!editingNotes && (
            <Button
              size="compact-sm"
              variant="subtle"
              onClick={() => {
                notes.setValues({ notes: entry.notes ?? "" });
                setEditingNotes(true);
              }}
            >
              {entry.notes ? "Edit notes" : "Add notes"}
            </Button>
          )}
          <Button
            size="compact-sm"
            variant="subtle"
            color="gray"
            disabled={busy}
            onClick={() => update.mutate({ hubVisibility: archived ? "active" : "archived" })}
          >
            {archived ? "Restore" : "Archive"}
          </Button>
          {archived && (
            <Button
              size="compact-sm"
              variant="subtle"
              color="red"
              disabled={busy}
              loading={remove.isPending}
              onClick={confirmDelete}
            >
              Delete
            </Button>
          )}
        </Group>
      </Stack>
    </Group>
  );
}

import { Alert, Button, Group, Paper, Stack, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import type { CategoryRow, EditionDetail } from "@runify/validation";
import { useMutation } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useState } from "react";
import { RaceLinks } from "@/components/race-links";
import { api, unwrap } from "@/lib/api";
import { formatDates, formatDistance, formatFee, formatLegs } from "@/lib/format";
import { CategoryModal } from "./category-modal";
import type { EditionEditor } from "./edit/use-edition-editor";
import { PublishControls } from "./publish-controls";

const hoursAndMinutes = (minutes: number) =>
  minutes % 60 === 0 ? `${minutes / 60} h` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

interface Props {
  edition: EditionDetail;
  apply: EditionEditor["apply"];
}

function summary(row: CategoryRow) {
  return [
    row.legs.length > 0
      ? formatLegs(row.legs)
      : row.distanceMeters
        ? formatDistance(row.distanceMeters)
        : null,
    formatFee(row),
    row.raceDate ? dayjs(row.raceDate).format("ddd D MMM") : null,
    row.startTime ? `Starts ${row.startTime}` : null,
    row.cutoffMinutes ? `Cut-off ${hoursAndMinutes(row.cutoffMinutes)}` : null,
    row.racePackStartsOn
      ? `Race pack ${formatDates(row.racePackStartsOn, row.racePackEndsOn)}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function CategorySection({ edition, apply }: Props) {
  const [editing, setEditing] = useState<CategoryRow | "new" | null>(null);

  return (
    <Stack gap="sm">
      <Text size="sm" c="dimmed">
        A distance is what a runner saves, such as a half marathon. Each is published on its own,
        and the public sees it only when the race is published too.
      </Text>
      {edition.rows.length === 0 ? (
        <Text>No distances yet.</Text>
      ) : (
        <Stack gap="xs" component="ul" p={0} m={0} style={{ listStyle: "none" }}>
          {edition.rows.map((row) => (
            <li key={row.id}>
              <CategoryItem apply={apply} row={row} onEdit={() => setEditing(row)} />
            </li>
          ))}
        </Stack>
      )}
      <Button w="fit-content" onClick={() => setEditing("new")}>
        Add distance
      </Button>
      {editing && (
        <CategoryModal
          key={editing === "new" ? "new" : editing.id}
          edition={edition}
          row={editing === "new" ? null : editing}
          apply={apply}
          onClose={() => setEditing(null)}
        />
      )}
    </Stack>
  );
}

function CategoryItem({
  apply,
  row,
  onEdit,
}: {
  apply: Props["apply"];
  row: CategoryRow;
  onEdit: () => void;
}) {
  const publish = useMutation({
    mutationFn: (publishStatus: "published" | "unpublished") =>
      apply(() =>
        unwrap(api.race.admin.rows({ id: row.id })["publish-status"].put({ publishStatus })),
      ),
  });
  const remove = useMutation({
    mutationFn: () => apply(() => unwrap(api.race.admin.rows({ id: row.id }).delete())),
  });

  const confirmDelete = () =>
    modals.openConfirmModal({
      title: `Delete ${row.name}?`,
      children: (
        <Text size="sm">
          This removes the distance from the race. It cannot be undone. A distance that runners have
          saved cannot be deleted; unpublish it instead.
        </Text>
      ),
      labels: { confirm: "Delete distance", cancel: "Keep it" },
      confirmProps: { color: "red" },
      onConfirm: () => remove.mutate(),
    });

  return (
    <Paper withBorder p="sm">
      <Stack gap="xs">
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Stack gap={2} style={{ minWidth: 0 }}>
            <Text fw={600} style={{ overflowWrap: "anywhere" }}>
              {row.name}
            </Text>
            <Text size="sm" c="dimmed">
              {summary(row) || "No distance or fee yet"}
            </Text>
          </Stack>
          <Button size="compact-sm" variant="default" onClick={onEdit} style={{ flexShrink: 0 }}>
            Edit
          </Button>
        </Group>
        <RaceLinks links={row.links} />
        <PublishControls
          noun="distance"
          status={row.publishStatus}
          pending={publish.isPending}
          problem={publish.error?.message ?? null}
          onChange={(next) => publish.mutate(next)}
        />
        {row.publishStatus !== "published" && (
          <Group gap="xs" align="center">
            <Button
              size="compact-xs"
              color="red"
              variant="subtle"
              loading={remove.isPending}
              onClick={confirmDelete}
            >
              Delete distance
            </Button>
          </Group>
        )}
        {remove.error && (
          <Alert color="red" role="alert" p="xs">
            {remove.error.message}
          </Alert>
        )}
      </Stack>
    </Paper>
  );
}

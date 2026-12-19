import { Alert, Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import type { CategoryRow, EditionDetail } from "@runify/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { RaceLinks } from "@/components/race-links";
import { api, unwrap } from "@/lib/api";
import { formatDistance, formatFee, formatLegs } from "@/lib/format";
import { CategoryModal } from "./category-modal";
import { adminEditionKey, adminEditionsKey } from "./keys";
import { PublishControls } from "./publish-controls";

const hoursAndMinutes = (minutes: number) =>
  minutes % 60 === 0 ? `${minutes / 60} h` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

function summary(row: CategoryRow) {
  return [
    row.legs.length > 0
      ? formatLegs(row.legs)
      : row.distanceMeters
        ? formatDistance(row.distanceMeters)
        : null,
    formatFee(row),
    row.startTime ? `Starts ${row.startTime}` : null,
    row.cutoffMinutes ? `Cut-off ${hoursAndMinutes(row.cutoffMinutes)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function CategorySection({ edition }: { edition: EditionDetail }) {
  const [editing, setEditing] = useState<CategoryRow | "new" | null>(null);

  return (
    <Stack gap="sm" component="section" aria-labelledby="categories-title">
      <Group justify="space-between" align="center">
        <Title order={2} size="h3" id="categories-title">
          Categories
        </Title>
        <Button size="xs" onClick={() => setEditing("new")}>
          Add category
        </Button>
      </Group>
      <Text size="sm" c="dimmed">
        A category is what a runner saves, such as a half marathon. Each is published on its own,
        and the public sees it only when the race is published too.
      </Text>
      {edition.rows.length === 0 ? (
        <Text c="dimmed">No categories yet.</Text>
      ) : (
        <Stack gap="xs" component="ul" p={0} m={0} style={{ listStyle: "none" }}>
          {edition.rows.map((row) => (
            <li key={row.id}>
              <CategoryItem edition={edition} row={row} onEdit={() => setEditing(row)} />
            </li>
          ))}
        </Stack>
      )}
      {editing && (
        <CategoryModal
          key={editing === "new" ? "new" : editing.id}
          edition={edition}
          row={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </Stack>
  );
}

function CategoryItem({
  edition,
  row,
  onEdit,
}: {
  edition: EditionDetail;
  row: CategoryRow;
  onEdit: () => void;
}) {
  const queryClient = useQueryClient();
  const accept = async (detail: EditionDetail) => {
    queryClient.setQueryData(adminEditionKey(edition.id), detail);
    await queryClient.invalidateQueries({ queryKey: adminEditionsKey });
  };
  const publish = useMutation({
    mutationFn: (publishStatus: "published" | "unpublished") =>
      unwrap(api.race.admin.rows({ id: row.id })["publish-status"].put({ publishStatus })),
    onSuccess: accept,
  });
  const remove = useMutation({
    mutationFn: () => unwrap(api.race.admin.rows({ id: row.id }).delete()),
    onSuccess: accept,
  });

  const confirmDelete = () =>
    modals.openConfirmModal({
      title: `Delete ${row.name}?`,
      children: (
        <Text size="sm">
          This removes the category from the race. It cannot be undone. A category that runners have
          saved cannot be deleted; unpublish it instead.
        </Text>
      ),
      labels: { confirm: "Delete category", cancel: "Keep it" },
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
          noun="category"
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
              Delete category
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

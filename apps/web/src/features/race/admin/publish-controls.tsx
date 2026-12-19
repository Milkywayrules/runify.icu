import { Alert, Badge, Button, Group, Stack, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import type { PublishStatus } from "@runify/validation";
import { PUBLISH_LABELS } from "@/lib/format";

const BADGE_COLOR: Record<PublishStatus, string> = {
  draft: "gray",
  published: "course",
  unpublished: "gray",
};

interface Props {
  noun: "race" | "distance";
  status: PublishStatus;
  pending: boolean;
  /** The API's reason the last attempt was refused. */
  problem: string | null;
  /** Why publishing is not possible right now, for example unsaved changes. */
  hold?: string;
  onChange: (next: "published" | "unpublished") => void;
}

export function PublishControls({ noun, status, pending, problem, hold, onChange }: Props) {
  const help: Record<PublishStatus, string> = {
    draft: `This ${noun} is a draft. Only race admins can see it.`,
    published: `Everyone can see this ${noun}, and runners can save it.`,
    unpublished: `This ${noun} is hidden from the public. Runners who saved it still see it, marked as no longer listed.`,
  };
  const unpublish = () =>
    modals.openConfirmModal({
      title: `Unpublish this ${noun}?`,
      children: (
        <Text size="sm">
          It disappears from the public list. Runners who saved it keep it, marked as no longer
          listed, and are told about the change. You can publish it again later.
        </Text>
      ),
      labels: { confirm: "Unpublish", cancel: "Keep published" },
      confirmProps: { color: "red" },
      onConfirm: () => onChange("unpublished"),
    });

  return (
    <Stack gap="xs" align="flex-start">
      <Group gap="xs" align="center">
        <Badge color={BADGE_COLOR[status]} variant={status === "published" ? "filled" : "light"}>
          {PUBLISH_LABELS[status]}
        </Badge>
        <Text size="sm" c="dimmed" style={{ flex: 1, minWidth: 200 }}>
          {help[status]}
        </Text>
      </Group>
      {status === "published" ? (
        <Button variant="default" size="xs" loading={pending} onClick={unpublish}>
          Unpublish
        </Button>
      ) : (
        <Button
          size="xs"
          loading={pending}
          disabled={Boolean(hold)}
          onClick={() => onChange("published")}
        >
          {status === "draft" ? "Publish" : "Publish again"}
        </Button>
      )}
      {hold && status !== "published" && (
        <Text size="sm" c="dimmed">
          {hold}
        </Text>
      )}
      {problem && (
        <Alert color="red" role="alert" p="xs">
          {problem}
        </Alert>
      )}
    </Stack>
  );
}

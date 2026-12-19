import { Alert, Badge, Button, Checkbox, Group, Stack, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { ROLES, type Role, type UserSummary } from "@runify/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useState } from "react";
import { meKey, useMe } from "@/features/account";
import { api, unwrap } from "@/lib/api";
import { usersKey } from "./keys";

export const ROLE_LABELS: Record<Role, string> = {
  runner: "Runner",
  race_admin: "Race admin",
  platform_super_admin: "Platform super admin",
};
const ROLE_HELP: Record<Role, string> = {
  runner: "Saves races and suggests new ones",
  race_admin: "Edits the catalog and reviews suggestions",
  platform_super_admin: "Manages users and platform settings",
};
const list = (roles: Role[]) =>
  roles.length ? roles.map((r) => ROLE_LABELS[r]).join(", ") : "no roles";

export function UserRow({ user }: { user: UserSummary }) {
  const queryClient = useQueryClient();
  const { me } = useMe();
  const [draft, setDraft] = useState<Role[]>(user.roles);
  const dirty = ROLES.some((role) => draft.includes(role) !== user.roles.includes(role));
  const self = me?.id === user.id;

  const save = useMutation({
    mutationFn: () => unwrap(api.ops.users({ id: user.id }).roles.put({ roles: draft })),
    onSuccess: async (saved) => {
      setDraft(saved.roles);
      notifications.show({ message: `Roles saved for ${user.name}` });
      await queryClient.invalidateQueries({ queryKey: usersKey });
      if (self) await queryClient.invalidateQueries({ queryKey: meKey });
    },
  });

  const confirm = () =>
    modals.openConfirmModal({
      title: `Change roles for ${user.name}?`,
      children: (
        <Stack gap="xs">
          <Text size="sm">
            {user.name} ({user.email}) will have: {list(draft)}.
          </Text>
          <Text size="sm" c="dimmed">
            Now: {list(user.roles)}.
          </Text>
          {self && (
            <Text size="sm" c="red">
              This is your own account. Removing a role takes away your access to its pages.
            </Text>
          )}
        </Stack>
      ),
      labels: { confirm: "Save roles", cancel: "Cancel" },
      onConfirm: () => save.mutate(),
    });

  return (
    <Stack
      component="li"
      gap="xs"
      py="sm"
      style={{ borderTop: "1px solid var(--mantine-color-default-border)" }}
    >
      <Group gap="xs" align="baseline">
        <Text fw={600} style={{ overflowWrap: "anywhere" }}>
          {user.name}
        </Text>
        {self && (
          <Badge variant="light" tt="none">
            You
          </Badge>
        )}
        {!user.emailVerified && (
          <Badge color="gray" variant="outline" tt="none">
            Email not verified
          </Badge>
        )}
      </Group>
      <Text size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>
        {user.email} · joined {dayjs(user.createdAt).format("D MMM YYYY")}
      </Text>
      <Checkbox.Group
        label={`Roles for ${user.name}`}
        value={draft}
        onChange={(values) => setDraft(ROLES.filter((role) => values.includes(role)))}
      >
        <Group gap="md" mt={4}>
          {ROLES.map((role) => (
            <Checkbox
              key={role}
              value={role}
              label={ROLE_LABELS[role]}
              description={ROLE_HELP[role]}
            />
          ))}
        </Group>
      </Checkbox.Group>
      {save.error && (
        <Alert color="red" role="alert" p="xs">
          {save.error.message}
        </Alert>
      )}
      <Group gap="xs">
        <Button size="xs" disabled={!dirty} loading={save.isPending} onClick={confirm}>
          Save roles
        </Button>
        <Button
          size="xs"
          variant="default"
          disabled={!dirty || save.isPending}
          onClick={() => {
            setDraft(user.roles);
            save.reset();
          }}
        >
          Undo
        </Button>
      </Group>
    </Stack>
  );
}

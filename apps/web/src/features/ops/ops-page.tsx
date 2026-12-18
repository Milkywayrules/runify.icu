import { Center, Group, Loader, Pagination, Select, Stack, TextInput, Title } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { ROLES, type Role } from "@runify/validation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/states";
import { api, unwrap } from "@/lib/api";
import { usersKey } from "./keys";
import { SettingsPanel } from "./settings-panel";
import { ROLE_LABELS, UserRow } from "./user-row";

const PAGE_SIZE = 20;
const ALL = "all";
const roleOptions = [
  { value: ALL, label: "All roles" },
  ...ROLES.map((value) => ({ value, label: ROLE_LABELS[value] })),
];

export function OpsPage() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role | null>(null);
  const [page, setPage] = useState(1);
  const [q] = useDebouncedValue(search.trim(), 300);

  const users = useQuery({
    queryKey: [...usersKey, q, role, page],
    queryFn: () =>
      unwrap(
        api.ops.users.get({
          query: { page, pageSize: PAGE_SIZE, q: q || undefined, role: role ?? undefined },
        }),
      ),
    placeholderData: keepPreviousData,
  });
  const data = users.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <Stack gap="xl" maw={820}>
      <Title order={1} size="h2">
        Platform
      </Title>
      <SettingsPanel />
      <Stack gap="sm" component="section" aria-labelledby="users-title">
        <Title order={2} size="h3" id="users-title">
          Users and roles
        </Title>
        <Group align="flex-end" gap="sm">
          <TextInput
            label="Search"
            placeholder="Name or email"
            value={search}
            onChange={(e) => {
              setSearch(e.currentTarget.value);
              setPage(1);
            }}
            style={{ flex: "1 1 220px" }}
          />
          <Select
            label="Role"
            data={roleOptions}
            value={role ?? ALL}
            allowDeselect={false}
            w={{ base: "100%", xs: 220 }}
            onChange={(value) => {
              setRole(ROLES.find((r) => r === value) ?? null);
              setPage(1);
            }}
          />
        </Group>
        {users.error && !data ? (
          <ErrorState error={users.error} retry={() => users.refetch()} />
        ) : !data ? (
          <Center mih={160}>
            <Loader aria-label="Loading" />
          </Center>
        ) : data.items.length === 0 ? (
          <EmptyState title="No users match">Try a different name, email or role.</EmptyState>
        ) : (
          <Stack gap={0} component="ul" p={0} m={0} style={{ listStyle: "none" }}>
            {data.items.map((user) => (
              <UserRow key={user.id} user={user} />
            ))}
          </Stack>
        )}
        {data && pages > 1 && (
          <Group justify="center">
            <Pagination value={page} onChange={setPage} total={pages} size="sm" siblings={0} />
          </Group>
        )}
      </Stack>
    </Stack>
  );
}

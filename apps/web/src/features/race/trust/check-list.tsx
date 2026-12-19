import { Anchor, Badge, Button, Center, Group, Loader, Paper, Stack, Text } from "@mantine/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/states";
import { adminEditionKey } from "@/features/race/admin";
import { api, unwrap } from "@/lib/api";
import { formatDates } from "@/lib/format";
import { Paging } from "./paging";

dayjs.extend(relativeTime);
const PAGE_SIZE = 20;
export const checksKey = ["admin", "checks"] as const;

export function CheckList() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: [...checksKey, page],
    queryFn: () => unwrap(api.race.admin.checks.get({ query: { page, pageSize: PAGE_SIZE } })),
    placeholderData: (previous) => previous,
  });
  const mark = useMutation({
    mutationFn: (id: string) => unwrap(api.race.admin.editions({ id }).checked.put()),
    onSuccess: (next) => {
      queryClient.setQueryData(adminEditionKey(next.id), next);
      return queryClient.invalidateQueries({ queryKey: checksKey });
    },
  });
  const data = list.data;

  if (list.error && !data) return <ErrorState error={list.error} retry={() => list.refetch()} />;
  if (!data)
    return (
      <Center mih={200}>
        <Loader aria-label="Loading" />
      </Center>
    );
  if (data.items.length === 0)
    return <EmptyState title="Nothing to check">Listed upcoming races show up here.</EmptyState>;

  return (
    <Stack gap="sm">
      {mark.error && (
        <Text size="sm" c="red" role="alert">
          {mark.error.message}
        </Text>
      )}
      <Stack gap="sm" component="ul" p={0} m={0} style={{ listStyle: "none" }}>
        {data.items.map((item) => (
          <li key={item.id}>
            <Paper withBorder p="sm">
              <Stack gap="xs">
                <Anchor
                  component={Link}
                  href={`/admin/races/${item.id}`}
                  fw={600}
                  style={{ overflowWrap: "anywhere" }}
                >
                  {item.title}
                </Anchor>
                <Text size="sm" c="dimmed">
                  {item.startDate
                    ? formatDates(item.startDate, null)
                    : item.expectedMonth
                      ? `Around ${dayjs(`${item.expectedMonth}-01`).format("MMMM YYYY")}`
                      : "Date TBA"}
                  {" · "}
                  {item.checkedAt ? `checked ${dayjs(item.checkedAt).fromNow()}` : "never checked"}
                </Text>
                <Group gap="xs">
                  {item.openReports > 0 && (
                    <Badge variant="light" color="red" tt="none">
                      {item.openReports === 1
                        ? "1 open report"
                        : `${item.openReports} open reports`}
                    </Badge>
                  )}
                  <Button
                    size="xs"
                    variant="default"
                    loading={mark.isPending && mark.variables === item.id}
                    onClick={() => mark.mutate(item.id)}
                  >
                    Still correct
                  </Button>
                </Group>
              </Stack>
            </Paper>
          </li>
        ))}
      </Stack>
      <Paging page={page} onChange={setPage} total={data.total} pageSize={data.pageSize} />
    </Stack>
  );
}

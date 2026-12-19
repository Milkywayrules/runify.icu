import {
  Badge,
  Button,
  Center,
  Group,
  Loader,
  Pagination,
  Paper,
  Stack,
  Switch,
  Text,
  Title,
  UnstyledButton,
} from "@mantine/core";
import type { InboxItem } from "@runify/validation";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/states";
import { notifyApi, unwrap } from "@/lib/api";
import { inboxKey } from "./keys";

dayjs.extend(relativeTime);
const PAGE_SIZE = 20;

export function InboxPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const list = useQuery({
    queryKey: [...inboxKey, "list", page, unreadOnly],
    queryFn: () =>
      unwrap(notifyApi.inbox.get({ query: { page, pageSize: PAGE_SIZE, unreadOnly } })),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: inboxKey });
  const markRead = useMutation({
    mutationFn: (id: string) => unwrap(notifyApi.inbox({ id }).read.post()),
    onSettled: refresh,
  });
  const markAll = useMutation({
    mutationFn: () => unwrap(notifyApi.inbox["read-all"].post()),
    onSettled: refresh,
  });

  const data = list.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const hasUnread = data?.items.some((item) => !item.readAt) ?? false;

  return (
    <Stack gap="md" maw={720} mx="auto">
      <Title order={1} size="h2">
        Inbox
      </Title>
      <Group justify="space-between">
        <Switch
          label="Unread only"
          checked={unreadOnly}
          onChange={(e) => {
            setUnreadOnly(e.currentTarget.checked);
            setPage(1);
          }}
        />
        <Button
          variant="default"
          size="xs"
          onClick={() => markAll.mutate()}
          loading={markAll.isPending}
          disabled={!hasUnread}
        >
          Mark all as read
        </Button>
      </Group>

      {list.error && !data ? (
        <ErrorState error={list.error} retry={() => list.refetch()} />
      ) : !data ? (
        <Center mih={200}>
          <Loader aria-label="Loading" />
        </Center>
      ) : data.items.length === 0 ? (
        unreadOnly ? (
          <EmptyState title="Nothing unread">You are all caught up.</EmptyState>
        ) : (
          <EmptyState
            title="Nothing here yet"
            action={
              <Button component={Link} href="/races" variant="light">
                Browse races
              </Button>
            }
          >
            When a race you saved changes its date, status or details, or we review a race you
            suggested, it shows up here.
          </EmptyState>
        )
      ) : (
        <Stack gap="xs" component="ul" p={0} m={0} style={{ listStyle: "none" }}>
          {data.items.map((item) => (
            <li key={item.id}>
              <Row item={item} onOpen={() => !item.readAt && markRead.mutate(item.id)} />
            </li>
          ))}
        </Stack>
      )}

      {data && pages > 1 && (
        <Group justify="center">
          <Pagination value={page} onChange={setPage} total={pages} size="sm" siblings={0} />
        </Group>
      )}
    </Stack>
  );
}

function Row({ item, onOpen }: { item: InboxItem; onOpen: () => void }) {
  const unread = !item.readAt;
  const body = (
    <Stack gap={4}>
      <Group gap="xs" wrap="nowrap" align="flex-start" justify="space-between">
        <Text fw={unread ? 700 : 500} style={{ overflowWrap: "anywhere" }}>
          {item.title}
        </Text>
        {unread && (
          <Badge variant="light" size="sm" style={{ flexShrink: 0 }}>
            New
          </Badge>
        )}
      </Group>
      {item.lines.map((line) => (
        <Text key={line} size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>
          {line}
        </Text>
      ))}
      <Text size="xs" c="dimmed" title={dayjs(item.createdAt).format("YYYY-MM-DD HH:mm")}>
        {dayjs(item.createdAt).fromNow()}
      </Text>
    </Stack>
  );
  return (
    <Paper
      withBorder
      p="sm"
      bd={unread ? "2px solid var(--mantine-primary-color-filled)" : undefined}
    >
      {item.href ? (
        <UnstyledButton component={Link} href={item.href} onClick={onOpen} display="block" w="100%">
          {body}
        </UnstyledButton>
      ) : (
        <Stack gap="xs" align="flex-start">
          {body}
          {unread && (
            <Button size="compact-xs" variant="default" onClick={onOpen}>
              Mark as read
            </Button>
          )}
        </Stack>
      )}
    </Paper>
  );
}

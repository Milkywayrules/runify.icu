import {
  Button,
  Center,
  Group,
  Loader,
  Pagination,
  SegmentedControl,
  Title,
  UnstyledButton,
  VisuallyHidden,
} from "@mantine/core";
import type { InboxItem } from "@runify/validation";
import { IconChecks } from "@tabler/icons-react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/states";
import { notifyApi, unwrap } from "@/lib/api";
import { byPeriod, shortTime } from "./days";
import classes from "./inbox.module.css";
import { inboxKey } from "./keys";
import { topicIcon } from "./topics";
import { useUnread } from "./use-unread";

const PAGE_SIZE = 20;

export function InboxPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const unread = useUnread(true);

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

  return (
    <div className={classes.page}>
      <div className={classes.head}>
        <Title order={1}>Inbox</Title>
        {unread > 0 && (
          <Button
            variant="subtle"
            px="xs"
            leftSection={<IconChecks size={20} aria-hidden />}
            onClick={() => markAll.mutate()}
            loading={markAll.isPending}
          >
            Mark all as read
          </Button>
        )}
      </div>
      <SegmentedControl
        aria-label="Which messages"
        fullWidth
        value={unreadOnly ? "unread" : "all"}
        onChange={(value) => {
          setUnreadOnly(value === "unread");
          setPage(1);
        }}
        data={[
          { value: "all", label: "All" },
          { value: "unread", label: unread > 0 ? `Unread (${unread})` : "Unread" },
        ]}
      />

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
        byPeriod(data.items).map(({ period, items }) => (
          <section key={period} aria-label={period}>
            <h2 className={classes.period}>{period}</h2>
            <ul className={classes.list}>
              {items.map((item) => (
                <li key={item.id}>
                  <Message item={item} onOpen={() => !item.readAt && markRead.mutate(item.id)} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {data && pages > 1 && (
        <Group justify="center">
          <Pagination value={page} onChange={setPage} total={pages} size="sm" siblings={0} />
        </Group>
      )}
    </div>
  );
}

function Message({ item, onOpen }: { item: InboxItem; onOpen: () => void }) {
  const unread = !item.readAt;
  const Icon = topicIcon(item.topic);
  const look = {
    className: classes.row,
    "data-unread": unread || undefined,
    "data-topic": item.topic ?? undefined,
  };
  const content = (
    <>
      <span className={classes.icon}>
        <Icon size={21} aria-hidden />
      </span>
      <span className={classes.text}>
        <span className={classes.top}>
          <span className={classes.title}>{item.title}</span>
          <time
            className={classes.time}
            dateTime={item.createdAt}
            title={dayjs(item.createdAt).format("D MMM YYYY, HH:mm")}
          >
            {shortTime(item.createdAt)}
            {unread && (
              <span className={classes.dot}>
                <VisuallyHidden>Unread</VisuallyHidden>
              </span>
            )}
          </time>
        </span>
        {item.lines.map((line) => (
          <span key={line} className={classes.line}>
            {line}
          </span>
        ))}
      </span>
    </>
  );
  if (item.href)
    return (
      <Link href={item.href} onClick={onOpen} {...look}>
        {content}
      </Link>
    );
  // Nothing to open: a press only marks it as read.
  return unread ? (
    <UnstyledButton onClick={onOpen} {...look}>
      {content}
    </UnstyledButton>
  ) : (
    <div {...look}>{content}</div>
  );
}

import {
  Anchor,
  Button,
  CopyButton,
  Group,
  Loader,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import type { CalendarFeed } from "@runify/validation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorState } from "@/components/states";
import { api, unwrap } from "@/lib/api";
import { feedKey } from "./keys";

export function CalendarFeedPanel() {
  const queryClient = useQueryClient();
  const feed = useQuery({
    queryKey: feedKey,
    queryFn: () => unwrap(api.race.schedule.feed.get()),
  });
  const done = (message: string) => (next: CalendarFeed) => {
    queryClient.setQueryData(feedKey, next);
    notifications.show({ message, color: "course" });
  };
  const failed = (error: Error) => notifications.show({ message: error.message, color: "red" });
  const create = useMutation({
    mutationFn: () => unwrap(api.race.schedule.feed.post()),
    onSuccess: done("Calendar link ready."),
    onError: failed,
  });
  const replace = useMutation({
    mutationFn: () => unwrap(api.race.schedule.feed.post()),
    onSuccess: done("New calendar link ready. The old one no longer works."),
    onError: failed,
  });
  const revoke = useMutation({
    mutationFn: () => unwrap(api.race.schedule.feed.delete()),
    onSuccess: done("Calendar link turned off."),
    onError: failed,
  });

  const path = feed.data?.path ?? null;
  const url = path ? `${window.location.origin}${path}` : null;
  const busy = create.isPending || replace.isPending || revoke.isPending;

  return (
    <Stack gap="xs" component="section" aria-labelledby="feed-title">
      <Title order={2} size="h3" id="feed-title">
        Calendar feed
      </Title>
      {feed.error && !feed.data ? (
        <ErrorState error={feed.error} retry={() => feed.refetch()} />
      ) : !feed.data ? (
        <Loader size="sm" aria-label="Loading calendar feed" />
      ) : url ? (
        <Stack gap="sm" maw={560}>
          <Text size="sm">
            Add this link to Google Calendar, Apple Calendar or Outlook and your active races stay
            up to date there. Anyone who has the link can see your listed races, so share it only
            with people you trust.
          </Text>
          <TextInput
            label="Private calendar link"
            value={url}
            readOnly
            onFocus={(e) => e.currentTarget.select()}
          />
          <Group gap="sm">
            <CopyButton value={url}>
              {({ copied, copy }) => (
                <Button variant="light" onClick={copy}>
                  {copied ? "Copied" : "Copy link"}
                </Button>
              )}
            </CopyButton>
            <Anchor href={url.replace(/^https?:/, "webcal:")} size="sm">
              Open in calendar app
            </Anchor>
          </Group>
          <Group gap="sm">
            <Button
              variant="default"
              size="xs"
              disabled={busy}
              loading={replace.isPending}
              onClick={() =>
                modals.openConfirmModal({
                  title: "Replace the calendar link",
                  children: (
                    <Text size="sm">
                      The current link stops working right away. Every calendar that uses it will
                      stop updating until you add the new link there.
                    </Text>
                  ),
                  labels: { confirm: "Replace link", cancel: "Keep current link" },
                  confirmProps: { color: "red" },
                  onConfirm: () => replace.mutate(),
                })
              }
            >
              Replace link
            </Button>
            <Button
              variant="default"
              size="xs"
              color="red"
              disabled={busy}
              loading={revoke.isPending}
              onClick={() =>
                modals.openConfirmModal({
                  title: "Turn off the calendar link",
                  children: (
                    <Text size="sm">
                      The link stops working and calendars that use it stop updating. You can create
                      a new link later.
                    </Text>
                  ),
                  labels: { confirm: "Turn off link", cancel: "Keep link" },
                  confirmProps: { color: "red" },
                  onConfirm: () => revoke.mutate(),
                })
              }
            >
              Turn off
            </Button>
          </Group>
        </Stack>
      ) : (
        <Stack gap="sm" align="flex-start" maw={560}>
          <Text size="sm">
            Show your active races in Google Calendar, Apple Calendar or Outlook. We make a private
            link that stays up to date. Anyone who has the link can see your listed races, so share
            it only with people you trust.
          </Text>
          <Button variant="light" onClick={() => create.mutate()} loading={create.isPending}>
            Create calendar link
          </Button>
        </Stack>
      )}
    </Stack>
  );
}

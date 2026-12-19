import { Anchor, Button, Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/router";
import { useMe } from "@/features/account";
import { api, unwrap } from "@/lib/api";
import { entriesKey, scheduleKey } from "./keys";

interface Props {
  rowId: string;
  rowName: string;
  cancelled: boolean;
}

/** Save action for one category. Renders nothing personal until the browser knows who is signed in. */
export function AddToSeason({ rowId, rowName, cancelled }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { me, has } = useMe();
  const runner = has("runner");

  const saved = useQuery({
    queryKey: entriesKey("active"),
    queryFn: () => unwrap(api.race.schedule.get({ query: { visibility: "active" } })),
    enabled: runner,
  });
  const add = useMutation({
    mutationFn: () => unwrap(api.race.schedule.post({ categoryRowId: rowId })),
    onSuccess: () =>
      notifications.show({ message: `${rowName} is on your season now.`, color: "course" }),
    onError: (error) => notifications.show({ message: error.message, color: "red" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: scheduleKey }),
  });

  if (cancelled)
    return (
      <Text size="sm" c="dimmed">
        Cancelled, so it cannot be added
      </Text>
    );
  if (me === undefined || (me && !runner)) return null;
  if (me === null)
    return (
      <Button
        component={Link}
        href={{ pathname: "/sign-in", query: { next: router.asPath } }}
        variant="default"
        size="xs"
        aria-label={`Sign in to add ${rowName} to your season`}
      >
        Sign in to add
      </Button>
    );
  if (saved.data?.some((entry) => entry.row.id === rowId))
    return (
      <Group gap="xs">
        <Text size="sm" fw={650} c="course">
          On your season
        </Text>
        <Anchor component={Link} href="/my-races" size="sm">
          View my season
        </Anchor>
      </Group>
    );
  return (
    <Button
      size="xs"
      onClick={() => add.mutate()}
      loading={add.isPending}
      disabled={saved.isPending}
      aria-label={`Add ${rowName} to my season`}
    >
      Add to my season
    </Button>
  );
}

import { ActionIcon, Indicator } from "@mantine/core";
import { IconBell } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { notifyApi, unwrap } from "@/lib/api";
import { unreadKey } from "./keys";

export function InboxBell() {
  const { data } = useQuery({
    queryKey: unreadKey,
    queryFn: () => unwrap(notifyApi.inbox["unread-count"].get()),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    retry: false,
  });
  if (!data) return null;
  const unread = data.count;
  return (
    <Indicator
      label={unread > 99 ? "99+" : unread}
      disabled={unread === 0}
      color="flare"
      size={18}
      offset={4}
      inline
    >
      <ActionIcon
        component={Link}
        href="/inbox"
        variant="subtle"
        color="gray"
        size="lg"
        aria-label={unread > 0 ? `Inbox, ${unread} unread` : "Inbox"}
      >
        <IconBell size={22} aria-hidden />
      </ActionIcon>
    </Indicator>
  );
}

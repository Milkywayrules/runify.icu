import { useQuery } from "@tanstack/react-query";
import { notifyApi, unwrap } from "@/lib/api";
import { unreadKey } from "./keys";

/** How many messages are waiting. 0 while signed out or unknown. */
export function useUnread(enabled: boolean): number {
  const { data } = useQuery({
    queryKey: unreadKey,
    queryFn: () => unwrap(notifyApi.inbox["unread-count"].get()),
    enabled,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    retry: false,
  });
  return enabled ? (data?.count ?? 0) : 0;
}

import { useQuery } from "@tanstack/react-query";
import { notifyApi, unwrap } from "@/lib/api";
import { inboxKey } from "./keys";

/** The newest messages, unread ones first. */
export function useLatestMessages(count: number) {
  const { data } = useQuery({
    queryKey: [...inboxKey, "latest", count],
    queryFn: async () => {
      const list = (unreadOnly: boolean) =>
        unwrap(notifyApi.inbox.get({ query: { page: 1, pageSize: count, unreadOnly } }));
      const [unread, all] = await Promise.all([list(true), list(false)]);
      const read = all.items.filter((item) => item.readAt !== null);
      return [...unread.items, ...read].slice(0, count);
    },
    refetchOnWindowFocus: true,
  });
  return data ?? [];
}

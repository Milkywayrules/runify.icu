export const inboxKey = ["inbox"] as const;
export const unreadKey = [...inboxKey, "unread"] as const;

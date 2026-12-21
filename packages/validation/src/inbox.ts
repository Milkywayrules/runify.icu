import { z } from "zod";
import { PageQuery } from "./common";

export const InboxQuery = PageQuery.extend({ unreadOnly: z.stringbool().default(false) });

/** What a message is about, so a list can show it at a glance. Null for a type this version does not know. */
export const INBOX_TOPICS = [
  "race_changed",
  "race_cancelled",
  "reminder",
  "registration",
  "news",
  "memories",
  "answer",
] as const;
export type InboxTopic = (typeof INBOX_TOPICS)[number];

export interface InboxItem {
  id: string;
  topic: InboxTopic | null;
  title: string;
  /** One line per change, e.g. "Start date: 2027-04-18 → 2027-05-02". */
  lines: string[];
  /** In-app path to open, or null. */
  href: string | null;
  createdAt: string;
  readAt: string | null;
}

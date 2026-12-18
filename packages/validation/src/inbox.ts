import { z } from "zod";
import { PageQuery } from "./common";

export const InboxQuery = PageQuery.extend({ unreadOnly: z.stringbool().default(false) });

export interface InboxItem {
  id: string;
  title: string;
  /** One line per change, e.g. "Start date: 2027-04-18 → 2027-05-02". */
  lines: string[];
  /** In-app path to open, or null. */
  href: string | null;
  createdAt: string;
  readAt: string | null;
}

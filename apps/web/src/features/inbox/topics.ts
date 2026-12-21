import type { InboxTopic } from "@runify/validation";
import {
  type Icon,
  IconBell,
  IconCalendarEvent,
  IconCalendarX,
  IconCamera,
  IconInbox,
  IconMessageCheck,
  IconSpeakerphone,
  IconTicket,
} from "@tabler/icons-react";

const ICONS: Record<InboxTopic, Icon> = {
  race_changed: IconCalendarEvent,
  race_cancelled: IconCalendarX,
  reminder: IconBell,
  registration: IconTicket,
  news: IconSpeakerphone,
  memories: IconCamera,
  answer: IconMessageCheck,
};

export const topicIcon = (topic: InboxTopic | null): Icon => (topic && ICONS[topic]) ?? IconInbox;

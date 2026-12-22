import { Badge, Group } from "@mantine/core";
import type { ScheduleEntry } from "@runify/validation";
import { EVENT_STATUS_LABELS } from "@/lib/format";

/** What is wrong with a saved race, in words. Nothing for a race that is on. */
export function EntryWords({ entry }: { entry: ScheduleEntry }) {
  const { eventStatus } = entry.edition;
  if (eventStatus === "scheduled" && entry.listed) return null;
  return (
    <Group gap={6} mt={4}>
      {eventStatus !== "scheduled" && <Badge color="red">{EVENT_STATUS_LABELS[eventStatus]}</Badge>}
      {!entry.listed && (
        <Badge color="gray" variant="outline">
          No longer listed
        </Badge>
      )}
    </Group>
  );
}

/** The date, struck through when it no longer holds. */
export function EntryDate({ entry, children }: { entry: ScheduleEntry; children: string }) {
  const off = entry.edition.eventStatus !== "scheduled" && entry.edition.startDate !== null;
  return off ? <s>{children}</s> : children;
}

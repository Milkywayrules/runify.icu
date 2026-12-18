import { Badge, Group } from "@mantine/core";
import type { EventStatus, Sport } from "@runify/validation";
import { EVENT_STATUS_LABELS, SPORT_LABELS } from "@/lib/format";

interface Props {
  sport: Sport;
  eventStatus: EventStatus;
  /** False when a saved race is no longer public. */
  listed?: boolean;
}

export function RaceBadges({ sport, eventStatus, listed = true }: Props) {
  return (
    <Group gap={6}>
      <Badge variant="light" tt="none">
        {SPORT_LABELS[sport]}
      </Badge>
      {eventStatus !== "scheduled" && (
        <Badge color="red" variant="filled" tt="none">
          {EVENT_STATUS_LABELS[eventStatus]}
        </Badge>
      )}
      {!listed && (
        <Badge color="gray" variant="outline" tt="none">
          No longer listed
        </Badge>
      )}
    </Group>
  );
}

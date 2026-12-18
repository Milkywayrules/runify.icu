import { Anchor, Group, Stack, Text } from "@mantine/core";
import type { EditionListItem } from "@runify/validation";
import Link from "next/link";
import { RaceBadges } from "@/components/race-badges";
import { RaceDate } from "@/components/race-date";
import { formatMoney, formatPlace } from "@/lib/format";
import { FLARE_TEXT, registrationNote } from "./registration";

export function RaceListItem({ race }: { race: EditionListItem }) {
  const place = formatPlace(race);
  const registration = registrationNote(race);
  return (
    <Group wrap="nowrap" align="flex-start" gap="md" py="sm">
      <RaceDate startDate={race.startDate} endDate={race.endDate} eventStatus={race.eventStatus} />
      <Stack gap={4} miw={0} style={{ flex: 1 }}>
        <Anchor
          component={Link}
          href={`/races/${race.slug}`}
          fw={700}
          fz="lg"
          lh={1.25}
          c="var(--mantine-color-text)"
          style={{ overflowWrap: "anywhere" }}
        >
          {race.title}
        </Anchor>
        <RaceBadges sport={race.sport} eventStatus={race.eventStatus} />
        <Text size="sm" c="dimmed">
          {[place, race.rowNames.join(", ") || null].filter(Boolean).join(" · ") ||
            "Distances to be announced"}
        </Text>
        <Group gap="md" style={{ rowGap: 2 }}>
          {race.feeFrom !== null && race.currency && (
            <Text size="sm">
              {race.feeFrom === 0
                ? "Free entry"
                : `From ${formatMoney(race.feeFrom, race.currency)}`}
            </Text>
          )}
          {registration && (
            <Text
              size="sm"
              c={registration.soon ? FLARE_TEXT : "dimmed"}
              fw={registration.soon ? 650 : 400}
            >
              {registration.text}
            </Text>
          )}
        </Group>
      </Stack>
    </Group>
  );
}

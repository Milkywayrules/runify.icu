import { Stack, Text } from "@mantine/core";
import type { EditionListItem } from "@runify/validation";
import Link from "next/link";
import { RaceBadges } from "@/components/race-badges";
import { RaceDate } from "@/components/race-date";
import { formatMoney, formatPlace } from "@/lib/format";
import { FLARE_TEXT } from "@/lib/theme";
import classes from "./browse.module.css";
import { registrationNote } from "./registration";

export function RaceListItem({ race }: { race: EditionListItem }) {
  const registration = registrationNote(race);
  return (
    <li className={classes.item}>
      <RaceDate startDate={race.startDate} endDate={race.endDate} eventStatus={race.eventStatus} />
      <Stack gap={4} miw={0} align="flex-start">
        <Link href={`/races/${race.slug}`} className={classes.title}>
          {race.title}
        </Link>
        <span className={classes.distances}>
          {race.rowNames.join(" · ") || "Distances to be announced"}
        </span>
        <Text size="sm" c="dimmed">
          {formatPlace(race) ?? "Place to be announced"}
        </Text>
        <RaceBadges sport={race.sport} eventStatus={race.eventStatus} />
      </Stack>
      <div className={classes.aside}>
        {race.feeFrom !== null && race.currency && (
          <Text size="sm" fw={600}>
            {race.feeFrom === 0 ? "Free entry" : `From ${formatMoney(race.feeFrom, race.currency)}`}
          </Text>
        )}
        {registration && (
          <Text
            size="sm"
            c={registration.soon ? FLARE_TEXT : "dimmed"}
            fw={registration.soon ? 700 : 400}
          >
            {registration.text}
          </Text>
        )}
      </div>
    </li>
  );
}

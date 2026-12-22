import { Badge } from "@mantine/core";
import type { EditionListItem } from "@runify/validation";
import { IconCheck } from "@tabler/icons-react";
import Link from "next/link";
import { Flag } from "@/components/flag";
import { RaceBanner } from "@/components/race-banner";
import { EVENT_STATUS_LABELS } from "@/lib/format";
import { shortMoney } from "@/lib/money";
import { raceDateText } from "./dates";
import { distanceNames } from "./distance-names";
import classes from "./race-card.module.css";
import { registrationNote } from "./registration";

export type CardView = "list" | "grid" | "photo";

export function RaceCard({
  race,
  view,
  saved,
}: {
  race: EditionListItem;
  view: CardView;
  saved: boolean;
}) {
  const registration = registrationNote(race);
  const place = race.city ?? race.province;
  const abroad = race.country !== "ID";
  const off = race.eventStatus !== "scheduled";
  const date = raceDateText(race, "short");
  const fee =
    race.feeFrom !== null && race.currency
      ? race.feeFrom === 0
        ? "Free"
        : `From ${shortMoney(race.feeFrom, race.currency)}`
      : null;
  return (
    <li className={classes.card} data-view={view}>
      <RaceBanner
        name={race.title}
        sport={race.sport}
        banner={race.banner}
        picture={race.picture}
        size={view === "list" ? "square" : "wide"}
        decorative
      />
      <div className={classes.text}>
        <Link href={`/races/${race.slug}`} className={classes.name}>
          {race.title}
        </Link>
        {off && (
          <Badge color="red" variant="filled" my={2}>
            {EVENT_STATUS_LABELS[race.eventStatus]}
          </Badge>
        )}
        <span>
          {off && race.startDate ? <s>{date}</s> : date}
          {race.rowNames.length > 0 && `, ${distanceNames(race.rowNames)}`}
        </span>
        {(place || abroad) && (
          <span className={classes.place}>
            {abroad && <Flag country={race.country} />}
            {place}
          </span>
        )}
        {(fee || registration) && (
          <span>
            {fee && <strong className={classes.fee}>{fee}</strong>}
            {fee && registration && ". "}
            {registration && (
              <span className={registration.soon ? classes.soon : undefined}>
                {registration.text}
              </span>
            )}
          </span>
        )}
        {saved && (
          <span className={classes.saved}>
            <IconCheck size={18} stroke={3} aria-hidden />
            In your races
          </span>
        )}
      </div>
    </li>
  );
}

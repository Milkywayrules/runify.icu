import { Card, Text, Title } from "@mantine/core";
import { type CategoryRow, type EditionDetail, ownRaceDay } from "@runify/validation";
import dayjs from "dayjs";
import { Legs } from "@/components/legs";
import { RaceLinks } from "@/components/race-links";
import { formatDistance } from "@/lib/format";
import { moneyRange } from "@/lib/money";
import { dateRange } from "../dates";
import { currentPhase, phasesFor } from "../registration";
import classes from "./distance-card.module.css";
import { priceNow, saleNote } from "./prices";
import shared from "./race-page.module.css";
import { Facts } from "./section";

const cutoff = (minutes: number) =>
  [minutes >= 60 && `${Math.floor(minutes / 60)} h`, minutes % 60 > 0 && `${minutes % 60} min`]
    .filter(Boolean)
    .join(" ");

export function DistanceCard({
  race,
  row,
  today,
}: {
  race: EditionDetail;
  row: CategoryRow;
  today: string;
}) {
  const phases = phasesFor(race.phases, row.id);
  const current = race.eventStatus === "cancelled" ? undefined : currentPhase(phases, today);
  const price = priceNow(race, row, today);
  const sale = saleNote(race, row.id, today);
  const day = ownRaceDay(race, row);
  const facts = [
    row.legs.length === 0 && row.distanceMeters !== null && formatDistance(row.distanceMeters),
    day && dayjs(day).format("dddd D MMM"),
    row.startTime && `starts ${row.startTime}`,
    row.cutoffMinutes !== null && `cut-off ${cutoff(row.cutoffMinutes)}`,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <Card component="article" className={classes.card}>
      <div className={classes.head}>
        <Title order={3} className={classes.name}>
          {row.name}
        </Title>
        {price && <strong>{price}</strong>}
      </div>
      {facts && (
        <Text size="sm" c="dimmed" className={classes.sentence}>
          {facts}
        </Text>
      )}
      {row.legs.length > 0 && <Legs legs={row.legs} />}
      {sale && !current && <Text size="sm">{sale.text}</Text>}
      {phases.length > 0 && (
        <Facts
          rows={phases.map((phase) => {
            const offer = phase.prices.find((p) => p.categoryRowId === row.id);
            return [
              <>
                {phase.name} {phase.id === current?.id && <span className={shared.open}>Now</span>}
                <Text span display="block" size="sm" c="dimmed">
                  {dateRange(phase.opensOn, phase.closesOn, race.startDate?.slice(0, 4))}
                  {offer?.quota && `, ${offer.quota.toLocaleString("en-US")} places`}
                </Text>
              </>,
              moneyRange([offer?.fee ?? null], row.currency) ?? "Price not known yet",
            ];
          })}
        />
      )}
      {row.description && (
        <Text size="sm" className={shared.prose}>
          {row.description}
        </Text>
      )}
      {row.benefits.length > 0 && (
        <Text size="sm" className={shared.prose}>
          <strong>You get:</strong> {row.benefits.join(", ")}
        </Text>
      )}
      <RaceLinks links={row.links} />
    </Card>
  );
}

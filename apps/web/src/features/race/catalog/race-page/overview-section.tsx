import { Card, Stack, Text } from "@mantine/core";
import type { EditionDetail } from "@runify/validation";
import type { Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { IconLabel } from "@/components/icon-label";
import { MEANING } from "@/components/meanings";
import { RaceLinks } from "@/components/race-links";
import { RaceNotices } from "@/features/race/trust";
import { moneyRange } from "@/lib/money";
import { jakartaToday } from "@/lib/today";
import { dateRange } from "../dates";
import { distanceNames } from "../distance-names";
import { currentPhase, registrationNote } from "../registration";
import { PhotoGallery } from "./photo-gallery";
import classes from "./race-page.module.css";
import { Facts, Section } from "./section";
import { packSpan } from "./steps";

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function entryFee(race: EditionDetail, today: string) {
  const currency = race.rows[0]?.currency;
  if (!currency) return null;
  const phase = race.eventStatus !== "cancelled" && currentPhase(race.phases, today);
  const now =
    phase &&
    moneyRange(
      phase.prices.map((price) => price.fee),
      currency,
    );
  if (now) return `${now} now`;
  return moneyRange(
    race.rows.flatMap((row) => [row.feeMin, row.feeMax]),
    currency,
  );
}

export function OverviewSection({ race }: { race: EditionDetail }) {
  const today = jakartaToday();
  const pack = packSpan(race);
  const gallery = race.photos.filter((photo) => photo.kind === "gallery");
  const registration = registrationNote(race, today)?.text;
  const facts = (
    [
      [MEANING.fee, "Entry", entryFee(race, today)],
      // Next to this label the word would stand there twice.
      [
        MEANING.registration,
        "Registration",
        registration && capital(registration.replace(/^Registration /, "")),
      ],
      [
        MEANING.racePack,
        "Race pack",
        pack && dateRange(pack.from, pack.to, race.startDate?.slice(0, 4)),
      ],
      [MEANING.distance, "Distances", distanceNames(race.rows.map((row) => row.name))],
      [
        MEANING.saved,
        "Saved by",
        race.saves > 0 && `${race.saves} ${race.saves === 1 ? "runner" : "runners"}`,
      ],
    ] as [Icon, string, string | null | undefined | false][]
  )
    .filter(([, , fact]) => fact)
    .map(([icon, label, fact]): [ReactNode, ReactNode] => [
      <IconLabel key={label} icon={icon}>
        {label}
      </IconLabel>,
      fact,
    ]);
  const summary = facts.length > 0 || race.notices.length > 0;
  const details = race.description || race.links.length > 0 || gallery.length > 0;
  return (
    <Section id="overview" title="Overview">
      <div className={summary && details ? classes.overview : classes.narrow}>
        {summary && (
          <Stack gap="md">
            {race.notices.length > 0 && (
              <Card>
                <RaceNotices notices={race.notices} />
              </Card>
            )}
            {facts.length > 0 && (
              <Card>
                <Facts rows={facts} />
              </Card>
            )}
          </Stack>
        )}
        {details && (
          <Stack gap="md">
            {race.description && <Text className={classes.prose}>{race.description}</Text>}
            <RaceLinks links={race.links} />
            {gallery.length > 0 && <PhotoGallery photos={gallery} title={race.title} />}
          </Stack>
        )}
      </div>
    </Section>
  );
}

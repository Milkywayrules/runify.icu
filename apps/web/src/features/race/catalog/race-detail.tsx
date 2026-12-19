import { Alert, Anchor, Divider, Group, List, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import type { CategoryRow, EditionDetail } from "@runify/validation";
import Head from "next/head";
import Link from "next/link";
import { Legs } from "@/components/legs";
import { RaceLinks } from "@/components/race-links";
import { AddToSeason } from "@/features/race/schedule";
import {
  daysLabel,
  formatDates,
  formatDistance,
  formatFee,
  formatPlace,
  SPORT_LABELS,
} from "@/lib/format";
import { FLARE_TEXT } from "@/lib/theme";
import { daysUntil } from "./dates";
import classes from "./race-detail.module.css";
import { registrationNote } from "./registration";

export interface DetailProps {
  race: EditionDetail;
  canonical: string;
}

const describe = (race: EditionDetail) => {
  const text = race.description?.replace(/\s+/g, " ").trim();
  if (text) return text.length > 160 ? `${text.slice(0, 157)}...` : text;
  const where = formatPlace(race);
  return `${race.title}: ${formatDates(race.startDate, race.endDate)}${where ? ` in ${where}` : ""}. Distances, fees and registration dates on runify.icu.`;
};

const cutoff = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours ? `${hours} h` : null, rest ? `${rest} min` : null].filter(Boolean).join(" ");
};

function Fact({ label, children }: { label: string; children: string }) {
  return (
    <Stack gap={0}>
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text className={classes.fact}>{children}</Text>
    </Stack>
  );
}

function Category({ row, cancelled }: { row: CategoryRow; cancelled: boolean }) {
  const legsTotal = row.legs.reduce((sum, leg) => sum + leg.distanceMeters, 0);
  const distance = row.distanceMeters ?? (legsTotal || null);
  const fee = formatFee(row);
  return (
    <Stack gap="xs" py="md">
      <Group justify="space-between" align="flex-start" gap="sm">
        <Title order={3}>{row.name}</Title>
        <AddToSeason rowId={row.id} rowName={row.name} cancelled={cancelled} />
      </Group>
      <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
        {distance !== null && <Fact label="Distance">{formatDistance(distance)}</Fact>}
        {fee && <Fact label="Entry fee">{fee}</Fact>}
        {row.startTime && <Fact label="Start time">{row.startTime}</Fact>}
        {row.cutoffMinutes !== null && <Fact label="Cut-off">{cutoff(row.cutoffMinutes)}</Fact>}
      </SimpleGrid>
      {row.legs.length > 0 && <Legs legs={row.legs} />}
      {row.description && (
        <Text size="sm" style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
          {row.description}
        </Text>
      )}
      {row.benefits.length > 0 && (
        <Stack gap={4}>
          <Text size="sm" c="dimmed">
            Included
          </Text>
          <List size="sm" spacing={2} aria-label={`${row.name} benefits`}>
            {row.benefits.map((benefit) => (
              <List.Item key={benefit}>{benefit}</List.Item>
            ))}
          </List>
        </Stack>
      )}
      <RaceLinks links={row.links} />
    </Stack>
  );
}

export function RaceDetail({ race, canonical }: DetailProps) {
  const registration = registrationNote(race);
  const place = formatPlace(race);
  const title = `${race.title} · runify.icu`;
  const description = describe(race);
  const days = race.startDate ? daysUntil(race.startDate) : null;
  const countdown =
    days !== null && days >= 0 && race.eventStatus === "scheduled" ? daysLabel(days) : null;
  const hasRacePack = Boolean(
    race.racePackStartsOn || race.racePackVenue || race.racePackProxy || race.racePackInfo,
  );
  const hasWindow = race.registrationOpensOn && race.registrationClosesOn;
  return (
    <Stack gap="lg" maw={820} mx="auto">
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonical} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={canonical} />
      </Head>
      <Anchor component={Link} href="/races" size="sm">
        All races
      </Anchor>

      <header className={classes.hero}>
        <p className={classes.date}>{formatDates(race.startDate, race.endDate)}</p>
        <Title order={1} className={classes.title}>
          {race.title}
        </Title>
        <p className={classes.place}>
          {[race.venue, place].filter(Boolean).join(", ") || "Place to be announced"}
        </p>
        <p className={classes.meta}>
          {[SPORT_LABELS[race.sport], race.organizerName && `by ${race.organizerName}`, countdown]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </header>

      {race.eventStatus === "cancelled" && (
        <Alert color="red" title="This race was cancelled">
          It can no longer be added to a season. Check the organiser's links for news.
        </Alert>
      )}
      {race.eventStatus === "postponed" && (
        <Alert color="flare" title="This race was postponed">
          The date shown may no longer apply. Check the organiser's links for the new date.
        </Alert>
      )}

      {race.eventStatus !== "cancelled" && (
        <Stack gap={4} component="section" aria-labelledby="registration">
          <Title order={2} size="h3" id="registration">
            Registration
          </Title>
          {registration ? (
            <Text c={registration.soon ? FLARE_TEXT : undefined} fw={registration.soon ? 650 : 400}>
              {registration.text}
            </Text>
          ) : (
            <Text c="dimmed">Registration dates have not been announced.</Text>
          )}
          {hasWindow && (
            <Text size="sm" c="dimmed">
              Window: {formatDates(race.registrationOpensOn, race.registrationClosesOn)}
            </Text>
          )}
        </Stack>
      )}

      {hasRacePack && (
        <Stack gap={4} component="section" aria-labelledby="race-pack">
          <Title order={2} size="h3" id="race-pack">
            Race pack collection
          </Title>
          {race.racePackStartsOn && (
            <Text>{formatDates(race.racePackStartsOn, race.racePackEndsOn)}</Text>
          )}
          {race.racePackVenue && <Text>{race.racePackVenue}</Text>}
          {race.racePackProxy && (
            <Text fw={600}>
              {race.racePackProxy === "allowed"
                ? "Someone else can collect it for you"
                : "You must collect it yourself"}
            </Text>
          )}
          {race.racePackInfo && (
            <Text size="sm" style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
              {race.racePackInfo}
            </Text>
          )}
        </Stack>
      )}

      <Stack gap={0} component="section" aria-labelledby="categories">
        <Title order={2} size="h3" id="categories" pb="xs">
          Categories
        </Title>
        {race.rows.length === 0 ? (
          <Text c="dimmed">No categories have been listed yet.</Text>
        ) : (
          race.rows.map((row) => (
            <div key={row.id}>
              <Divider />
              <Category row={row} cancelled={race.eventStatus === "cancelled"} />
            </div>
          ))
        )}
      </Stack>

      {race.links.length > 0 && (
        <Stack gap={4} component="section" aria-labelledby="links">
          <Title order={2} size="h3" id="links">
            Links
          </Title>
          <RaceLinks links={race.links} />
        </Stack>
      )}

      {race.description && (
        <Stack gap={4} component="section" aria-labelledby="about">
          <Title order={2} size="h3" id="about">
            About this race
          </Title>
          <Text style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
            {race.description}
          </Text>
        </Stack>
      )}
    </Stack>
  );
}

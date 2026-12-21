import { Badge, Button, Title } from "@mantine/core";
import type { EditionDetail, ScheduleEntry } from "@runify/validation";
import { IconExternalLink } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { DaysProgress } from "@/components/days-progress";
import { Flag } from "@/components/flag";
import { IconLabel } from "@/components/icon-label";
import { MEANING } from "@/components/meanings";
import { RaceBanner } from "@/components/race-banner";
import { StampedBanner } from "@/components/stamp";
import { SaveRace, stampOf } from "@/features/race/schedule";
import { EVENT_STATUS_LABELS, formatFinishTime, formatPlace, SPORT_LABELS } from "@/lib/format";
import { jakartaToday } from "@/lib/today";
import { daysUntil, raceDateText } from "../dates";
import { registrationNote } from "../registration";
import classes from "./race-page.module.css";

interface Props {
  race: EditionDetail;
  entries: ScheduleEntry[];
  loading: boolean;
}

export function RaceHead({ race, entries, loading }: Props) {
  const today = jakartaToday();
  // My stuff leaves out the stamp of this same entry.
  const finished = entries.find((entry) => entry.finishSeconds !== null);
  const off = race.eventStatus !== "scheduled";
  const date = raceDateText(race);
  const days = race.startDate && !off ? daysUntil(race.startDate, today) : -1;
  const place = [race.venue, formatPlace(race)].filter(Boolean).join(", ");

  return (
    <header className={classes.head}>
      <Hero race={race} finished={finished} loading={loading} />
      <div className={classes.headText}>
        {off && (
          <Badge color="red" variant="filled" size="lg" mb={6}>
            {EVENT_STATUS_LABELS[race.eventStatus]}
          </Badge>
        )}
        <Title order={1}>{race.title}</Title>
        <p>
          <IconLabel icon={MEANING.date}>{off && race.startDate ? <s>{date}</s> : date}</IconLabel>
        </p>
        <p className={classes.place}>
          <IconLabel icon={MEANING.place}>
            {(place || race.country !== "ID") && <Flag country={race.country} />}
            {place || "Place not announced yet"}
          </IconLabel>
        </p>
        <p className={classes.place}>
          <IconLabel icon={MEANING.sport}>
            {SPORT_LABELS[race.sport]}
            {race.organizerName && `, by ${race.organizerName}`}
          </IconLabel>
        </p>
        {finished?.finishSeconds != null && (
          <p className={classes.finish}>
            <strong>{formatFinishTime(finished.finishSeconds)}</strong> {finished.row.name}
          </p>
        )}
        {days >= 0 && (
          <div className={classes.days}>
            <DaysProgress days={days} />
          </div>
        )}
        {race.eventStatus === "cancelled" && (
          <p className={classes.news}>
            This race will not happen. The organizer's links may tell you about refunds.
          </p>
        )}
        {race.eventStatus === "postponed" && (
          <p className={classes.news}>
            The new date is not known yet. The organizer's links may have news.
          </p>
        )}
        <Actions race={race} entries={entries} loading={loading} today={today} />
      </div>
    </header>
  );
}

function Hero({
  race,
  finished,
  loading,
}: {
  race: EditionDetail;
  finished: ScheduleEntry | undefined;
  loading: boolean;
}) {
  const stamp = finished && stampOf(finished);
  const time = stamp?.finishTime ?? null;
  // A time that changes while the page is open was saved here just now, so its stamp lands.
  const [shown, setShown] = useState<{ time: number | null; land: boolean }>();
  if (!loading && shown?.time !== time)
    setShown({ time, land: shown !== undefined && time !== null });
  const land = shown?.land ?? false;
  useEffect(() => {
    if (land && time) window.scrollTo({ top: 0 });
  }, [land, time]);

  const picture = race.photos.find((photo) => photo.kind === "picture");
  const { title, sport, banner } = race;
  const look = { sport, banner, picture: picture?.url ?? null, edge: true };
  return (
    <div className={classes.hero}>
      <div className={classes.art}>
        {stamp ? (
          <StampedBanner key={stamp.finishTime} {...stamp} {...look} land={land} />
        ) : (
          <RaceBanner {...look} name={title} size="wide" decorative />
        )}
      </div>
      {picture && <p className={classes.source}>Picture: {picture.source}</p>}
    </div>
  );
}

/** Saving and registering. A bar at the bottom of the phone until the race is saved. */
function Actions({ race, entries, loading, today }: Props & { today: string }) {
  const saved = entries.some((entry) => entry.hubVisibility === "active");
  const lastDay = race.endDate ?? race.startDate;
  const past = lastDay !== null && lastDay < today;
  const register = race.links.find((link) => link.kind === "registration");
  const open = registrationNote(race, today)?.state === "open";
  const joined = entries.some((entry) => entry.runnerStatus !== "planned");
  const bar = !saved && !past && race.eventStatus !== "cancelled" && race.rows.length > 0;
  return (
    <div
      className={classes.actions}
      data-waiting={loading || undefined}
      data-bar={(!loading && bar) || undefined}
    >
      <SaveRace edition={race} />
      {register && open && !joined && (
        <Button
          component="a"
          href={register.url}
          target="_blank"
          rel="noopener noreferrer"
          variant="default"
          rightSection={<IconExternalLink size={16} aria-hidden />}
        >
          Register
        </Button>
      )}
    </div>
  );
}

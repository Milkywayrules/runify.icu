import type { ScheduleEntry } from "@runify/validation";
import { DaysProgress } from "@/components/days-progress";
import { RaceBanner } from "@/components/race-banner";
import { StampedBanner } from "@/components/stamp";
import { formatDay, formatFinishTime } from "@/lib/format";
import { stampOf } from "../after-race";
import { type EntriesProps, stateOf } from "./entry-list";
import { EntryDate, EntryWords } from "./entry-words";
import classes from "./my-races.module.css";
import { countdownOf, whenOf } from "./words";
import { daysBetween, firstDayOf } from "./year";

/** Days until race day, and how many there were when the race was saved. */
export function trainingDays(entry: ScheduleEntry, today: string) {
  const day = firstDayOf(entry) ?? today;
  return {
    days: Math.max(0, daysBetween(today, day)),
    span: Math.max(0, daysBetween(entry.createdAt.slice(0, 10), day)),
  };
}

export function EntryCards({ entries, today, year, onOpen }: EntriesProps) {
  return (
    <ul className={classes.cards}>
      {entries.map((entry) =>
        stampOf(entry) ? (
          <StampedCard key={entry.id} entry={entry} onOpen={onOpen} />
        ) : (
          <EntryCard key={entry.id} entry={entry} today={today} year={year} onOpen={onOpen} />
        ),
      )}
    </ul>
  );
}

function StampedCard({ entry, onOpen }: Pick<EntriesProps, "onOpen"> & { entry: ScheduleEntry }) {
  const stamp = stampOf(entry);
  if (!stamp) return null;
  return (
    <li className={classes.finished}>
      <StampedBanner {...stamp} />
      <div className={classes.line}>
        <button type="button" className={classes.name} onClick={() => onOpen(entry)}>
          {stamp.title}
        </button>
        <strong>{formatFinishTime(stamp.finishTime)}</strong>
      </div>
      <div className={classes.meta}>
        {formatDay(stamp.date)}, {stamp.distance}
      </div>
      <EntryWords entry={entry} />
    </li>
  );
}

function EntryCard({
  entry,
  today,
  year,
  onOpen,
}: Omit<EntriesProps, "entries"> & { entry: ScheduleEntry }) {
  const { edition } = entry;
  const countdown = countdownOf(entry, today);
  return (
    <li className={classes.card}>
      <RaceBanner
        name={edition.title}
        sport={edition.sport}
        banner={edition.banner}
        picture={entry.picture}
        size="slim"
        decorative
      />
      <div className={classes.line}>
        <button type="button" className={classes.name} onClick={() => onOpen(entry)}>
          {edition.title}
        </button>
        {countdown && <strong>{countdown}</strong>}
      </div>
      <div className={classes.meta}>
        <EntryDate entry={entry}>{whenOf(entry, year)}</EntryDate>
        {`, ${stateOf(entry, today)}`}
      </div>
      <EntryWords entry={entry} />
      {countdown && (
        <div className={classes.progress}>
          <DaysProgress {...trainingDays(entry, today)} barOnly />
        </div>
      )}
    </li>
  );
}

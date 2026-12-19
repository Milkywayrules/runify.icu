import type { ScheduleEntry } from "@runify/validation";
import { RaceBanner } from "@/components/race-banner";
import { formatFinishTime, RUNNER_STATUS_LABELS } from "@/lib/format";
import { EntryDate, EntryWords } from "./entry-words";
import classes from "./my-races.module.css";
import { countdownOf, whenOf } from "./words";
import { lastDayOf, stageOf } from "./year";

export interface EntriesProps {
  entries: ScheduleEntry[];
  today: string;
  /** Dates of this year are written without it. */
  year: number;
  onOpen: (entry: ScheduleEntry) => void;
}

/** "Registered, 10K", or the finish time once there is one. */
export function stateOf(entry: ScheduleEntry, today: string) {
  const waiting =
    stageOf(entry, today) === "done" && entry.runnerStatus !== "dnf" && !entry.finishSeconds;
  const last = lastDayOf(entry);
  const label =
    waiting && last && last <= today
      ? "Add your finish time"
      : RUNNER_STATUS_LABELS[entry.runnerStatus];
  return `${label}, ${entry.row.name}`;
}

export function EntryList({ entries, today, year, onOpen }: EntriesProps) {
  return (
    <ul className={classes.list}>
      {entries.map((entry) => {
        const { edition } = entry;
        const countdown = countdownOf(entry, today);
        return (
          <li key={entry.id} className={classes.row}>
            <div className={classes.thumb}>
              <RaceBanner
                name={edition.title}
                sport={edition.sport}
                banner={edition.banner}
                picture={entry.picture}
                size="square"
                decorative
              />
            </div>
            <div className={classes.text}>
              <button type="button" className={classes.name} onClick={() => onOpen(entry)}>
                {edition.title}
              </button>
              <div className={classes.meta}>
                <EntryDate entry={entry}>{whenOf(entry, year)}</EntryDate>
                {countdown && `, ${countdown}`}
              </div>
              <div className={classes.meta}>{stateOf(entry, today)}</div>
              <EntryWords entry={entry} />
            </div>
            {entry.finishSeconds && (
              <strong className={classes.time}>{formatFinishTime(entry.finishSeconds)}</strong>
            )}
          </li>
        );
      })}
    </ul>
  );
}

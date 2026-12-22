import dayjs from "dayjs";
import { useToday } from "@/components/use-today";
import classes from "./year-line.module.css";

export interface YearRace {
  id: string;
  /** YYYY-MM-DD, in the year shown. */
  date: string;
  finished: boolean;
  title: string;
}

const MONTHS = [0, 3, 6, 9, 11];

export function YearLine({ year, races }: { year: number; races: YearRace[] }) {
  const today = useToday();
  const start = dayjs(`${year}-01-01`);
  const days = start.add(1, "year").diff(start, "day");
  const place = (date: string) =>
    `${Math.min(100, Math.max(0, ((dayjs(date).diff(start, "day") + 0.5) / days) * 100)).toFixed(1)}%`;
  const done = races.filter((race) => race.finished).length;
  const coming = races.filter((race) => !race.finished && (!today || race.date >= today)).length;
  const summary = `${done} done, ${coming} to go`;
  const list = races
    .map((r) => `${r.title}, ${dayjs(r.date).format("D MMMM")}${r.finished ? ", finished" : ""}`)
    .join("; ");
  return (
    <div>
      <div
        className={classes.line}
        role="img"
        aria-label={`${year}: ${summary}${list && `. ${list}`}`}
      >
        {today && <i className={classes.passed} style={{ width: place(today) }} />}
        {races.map((race) => (
          <b
            key={race.id}
            className={classes.dot}
            style={{ left: place(race.date) }}
            data-finished={race.finished || undefined}
          />
        ))}
        {MONTHS.map((month) => (
          <span
            key={month}
            className={classes.month}
            style={{ left: place(start.month(month).date(15).format("YYYY-MM-DD")) }}
          >
            {start.month(month).format("MMM")}
          </span>
        ))}
      </div>
      <strong>{summary}.</strong>
    </div>
  );
}

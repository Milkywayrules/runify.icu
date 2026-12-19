import type { EditionListItem } from "@runify/validation";
import dayjs from "dayjs";
import Link from "next/link";
import { Flag } from "@/components/flag";
import { RaceBanner } from "@/components/race-banner";
import { formatDates } from "@/lib/format";
import classes from "./home.module.css";

/** A large race can have a dozen. */
const distances = (names: string[]) =>
  names.length > 4
    ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`
    : names.join(", ");

/** Races from the catalog, to look at. */
export function RaceCards({ races }: { races: EditionListItem[] }) {
  return (
    <ul className={classes.grid}>
      {races.map((race) => (
        <li key={race.id} className={classes.race}>
          <RaceBanner
            name={race.title}
            sport={race.sport}
            banner={race.banner}
            picture={race.picture}
            size="wide"
            decorative
          />
          <Link href={`/races/${race.slug}`} className={classes.name}>
            {race.title}
          </Link>
          <div className={classes.meta}>
            {race.startDate || !race.expectedMonth
              ? formatDates(race.startDate, race.endDate)
              : `Around ${dayjs(race.expectedMonth).format("MMMM YYYY")}`}
            {race.rowNames.length > 0 && `, ${distances(race.rowNames)}`}
          </div>
          {race.city && (
            <div className={classes.meta}>
              <Flag country={race.country} /> {race.city}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

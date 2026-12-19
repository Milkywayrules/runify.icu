import type { ScheduleEntry } from "@runify/validation";
import Link from "next/link";
import { DaysProgress } from "@/components/days-progress";
import { RaceBanner } from "@/components/race-banner";
import { trainingDays } from "../my-races/entry-cards";
import { EntryDate, EntryWords } from "../my-races/entry-words";
import { countdownOf, whenOf } from "../my-races/words";
import classes from "./home.module.css";
import { todosOf } from "./todo";

export function NextRaceCard({ entry, today }: { entry: ScheduleEntry; today: string }) {
  const { edition, row } = entry;
  const todos = todosOf(entry, today);
  return (
    <li className={classes.card}>
      <RaceBanner
        name={edition.title}
        sport={edition.sport}
        banner={edition.banner}
        picture={entry.picture}
        size="wide"
        decorative
      />
      <Link
        href={entry.listed ? `/races/${edition.slug}` : `/my-races?race=${entry.id}`}
        className={classes.name}
      >
        {edition.title}
      </Link>
      <div className={classes.meta}>
        <EntryDate entry={entry}>{whenOf(entry, Number(today.slice(0, 4)))}</EntryDate>
        {edition.city && `, ${edition.city}`}
      </div>
      <div className={classes.meta}>{row.name}</div>
      <EntryWords entry={entry} />
      {countdownOf(entry, today) && (
        <div className={classes.days}>
          <DaysProgress {...trainingDays(entry, today)} />
        </div>
      )}
      {todos.length > 0 && (
        <ul className={classes.todos}>
          {todos.map(({ text, done }) => (
            <li key={text} data-done={done || undefined}>
              {text}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

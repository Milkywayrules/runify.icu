import type { EditionListItem } from "@runify/validation";
import { type CardView, RaceCard } from "./race-card";
import classes from "./race-card.module.css";
import { useSavedRaces } from "./use-saved-races";

export function RaceCards({
  races,
  view,
  label,
}: {
  races: EditionListItem[];
  view: CardView;
  label: string;
}) {
  const saved = useSavedRaces();
  return (
    <ul className={classes.cards} data-view={view} aria-label={label}>
      {races.map((race) => (
        <RaceCard key={race.id} race={race} view={view} saved={saved.has(race.id)} />
      ))}
    </ul>
  );
}

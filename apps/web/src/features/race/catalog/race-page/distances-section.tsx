import { Card } from "@mantine/core";
import type { EditionDetail } from "@runify/validation";
import { IconLayoutList, IconList } from "@tabler/icons-react";
import { useView, ViewSwitch } from "@/components/view-switch";
import { jakartaToday } from "@/lib/today";
import { DistanceCard } from "./distance-card";
import { priceNow } from "./prices";
import classes from "./race-page.module.css";
import { Facts, Section } from "./section";

const VIEWS = ["cards", "list"] as const;
const OPTIONS = [
  { value: "cards" as const, label: "Cards", icon: IconLayoutList },
  { value: "list" as const, label: "Short list", icon: IconList },
];

export function DistancesSection({ race }: { race: EditionDetail }) {
  const [stored, setView] = useView("runify-distances-view", VIEWS, "cards");
  const choice = race.rows.length > 1;
  const view = choice ? stored : "cards";
  const today = jakartaToday();
  return (
    <Section
      id="distances"
      title="Distances"
      aside={
        choice && (
          <ViewSwitch
            label="Layout of the distances"
            value={view}
            onChange={setView}
            options={OPTIONS}
            iconsOnly
          />
        )
      }
    >
      {view === "cards" ? (
        <div className={classes.cards}>
          {race.rows.map((row) => (
            <DistanceCard key={row.id} race={race} row={row} today={today} />
          ))}
        </div>
      ) : (
        <Card className={classes.narrow}>
          <Facts
            rows={race.rows.map((row) => [
              row.startTime ? `${row.name}, ${row.startTime}` : row.name,
              priceNow(race, row, today) ?? "Price not known yet",
            ])}
          />
        </Card>
      )}
    </Section>
  );
}

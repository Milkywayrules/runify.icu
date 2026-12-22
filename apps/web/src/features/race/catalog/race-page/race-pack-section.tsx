import { Card, Text } from "@mantine/core";
import type { EditionDetail } from "@runify/validation";
import { dateRange } from "../dates";
import classes from "./race-page.module.css";
import { Facts, Section } from "./section";
import { packSpan, packWindows } from "./steps";

const PROXY = {
  allowed: "Yes",
  not_allowed: "No, collect it yourself",
};

export const hasRacePack = (race: EditionDetail) =>
  Boolean(packSpan(race) || race.racePackVenue || race.racePackProxy || race.racePackInfo);

export function RacePackSection({ race }: { race: EditionDetail }) {
  const year = race.startDate?.slice(0, 4);
  const span = packSpan(race);
  const windows = packWindows(race);
  return (
    <Section id="race-pack" title="Race pack">
      <div className={classes.cards}>
        <Card>
          <Facts
            rows={[
              ["When", span && dateRange(span.from, span.to, year)],
              ["Where", race.racePackVenue],
              ["Can a friend collect it?", race.racePackProxy && PROXY[race.racePackProxy]],
            ]}
          />
          {race.racePackInfo && (
            <div className={classes.stepFacts}>
              <strong>What to bring</strong>
              <Text className={classes.prose}>{race.racePackInfo}</Text>
            </div>
          )}
        </Card>
        {windows.length > 0 && (
          <Card>
            <strong>Days per distance</strong>
            <div className={classes.stepFacts}>
              <Facts
                rows={windows.map(({ label, open }) => [
                  label,
                  dateRange(open.from, open.to, year),
                ])}
              />
            </div>
          </Card>
        )}
      </div>
    </Section>
  );
}

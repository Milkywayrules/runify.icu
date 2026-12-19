import { VisuallyHidden } from "@mantine/core";
import type { EditionDetail } from "@runify/validation";
import { IconHeart } from "@tabler/icons-react";
import type { LayoutOptions } from "@/components/layout";
import { Shortcuts } from "@/components/shortcuts";
import { MyStuff, useMyEntries } from "@/features/race/schedule";
import { CheckedLine } from "@/features/race/trust";
import { DatesSection } from "./dates-section";
import { DistancesSection } from "./distances-section";
import { RaceMeta } from "./meta";
import { OverviewSection } from "./overview-section";
import { hasPlace, PlaceSection } from "./place-section";
import { RaceHead } from "./race-head";
import { hasRacePack, RacePackSection } from "./race-pack-section";
import classes from "./race-page.module.css";
import { Section } from "./section";
import { raceSteps } from "./steps";

export interface DetailProps {
  race: EditionDetail;
  canonical: string;
}

export const racePageLayout = ({ race }: DetailProps): LayoutOptions => ({
  hideTabs: true,
  hidingHeader: true,
  bar: {
    title: race.title,
    backHref: "/races",
    aside: race.saves > 0 && (
      <span className={classes.saves}>
        <IconHeart size={18} aria-hidden />
        {race.saves}
        <VisuallyHidden>{race.saves === 1 ? "runner" : "runners"} saved this race</VisuallyHidden>
      </span>
    ),
  },
});

export function RacePage({ race, canonical }: DetailProps) {
  const { entries, loading } = useMyEntries(race.id);
  const steps = raceSteps(race);
  // A section without content goes, and its shortcut with it.
  const sections = [
    {
      id: "my-stuff",
      label: "My stuff",
      show: entries.length > 0,
      content: (
        <Section id="my-stuff" title="My stuff">
          <MyStuff edition={race} />
        </Section>
      ),
    },
    { id: "overview", label: "Overview", show: true, content: <OverviewSection race={race} /> },
    {
      id: "dates",
      label: "Dates",
      show: steps.length > 0,
      content: <DatesSection race={race} steps={steps} />,
    },
    {
      id: "race-pack",
      label: "Race pack",
      show: hasRacePack(race),
      content: <RacePackSection race={race} />,
    },
    {
      id: "distances",
      label: "Distances",
      show: race.rows.length > 0,
      content: <DistancesSection race={race} />,
    },
    { id: "place", label: "Place", show: hasPlace(race), content: <PlaceSection race={race} /> },
  ].filter((section) => section.show);

  return (
    <article className={classes.page}>
      <RaceMeta race={race} canonical={canonical} />
      <RaceHead race={race} entries={entries} loading={loading} />
      {sections.length > 1 && (
        <Shortcuts items={sections.map(({ id, label }) => ({ id, label }))} />
      )}
      {sections.map(({ id, content }) => (
        <div key={id}>{content}</div>
      ))}
      <div className={classes.checked}>
        <CheckedLine checkedAt={race.checkedAt} editionId={race.id} title={race.title} />
      </div>
    </article>
  );
}

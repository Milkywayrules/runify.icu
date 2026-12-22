import { Card } from "@mantine/core";
import type { EditionDetail } from "@runify/validation";
import { IconCalendarMonth, IconLayoutList, IconTimelineEvent } from "@tabler/icons-react";
import { useState } from "react";
import { MonthCalendar } from "@/components/month-calendar";
import { RaceTimeline } from "@/components/race-timeline";
import { useView, ViewSwitch } from "@/components/view-switch";
import { jakartaToday } from "@/lib/today";
import { registrationNote } from "../registration";
import { calendarItems, openingMonth } from "./calendar-items";
import classes from "./race-page.module.css";
import { Facts, Section } from "./section";
import type { Step } from "./steps";

const VIEWS = ["timeline", "cards", "calendar"] as const;
const OPTIONS = [
  { value: "timeline" as const, label: "Timeline", icon: IconTimelineEvent },
  { value: "cards" as const, label: "Cards", icon: IconLayoutList },
  { value: "calendar" as const, label: "Calendar", icon: IconCalendarMonth },
];

export function DatesSection({ race, steps }: { race: EditionDetail; steps: Step[] }) {
  const [stored, setView] = useView("runify-dates-view", VIEWS, "timeline");
  // One date looks the same in every layout.
  const choice = steps.length > 1 || steps.some((step) => step.points.length > 0);
  const view = choice ? stored : "timeline";
  const today = jakartaToday();
  const items = calendarItems(race);
  const note = registrationNote(race, today);
  const open = note?.state === "open" && <span className={classes.open}>{note.text}</span>;
  return (
    <Section
      id="dates"
      title="Dates"
      aside={
        choice && (
          <ViewSwitch
            label="Layout of the dates"
            value={view}
            onChange={setView}
            options={items.length > 0 ? OPTIONS : OPTIONS.slice(0, 2)}
            iconsOnly
          />
        )
      }
    >
      <div className={view === "cards" ? undefined : classes.narrow}>
        {view === "cards" ? (
          <div className={classes.cards}>
            {steps.map((step) => (
              <Card key={step.id}>
                <strong>
                  {step.title}, {step.date}
                </strong>
                {step.id === "registration" && open && <div>{open}</div>}
                {step.points.length > 0 && (
                  <div className={classes.stepFacts}>
                    <Facts rows={step.points.map((point) => [point.title, point.text])} />
                  </div>
                )}
              </Card>
            ))}
          </div>
        ) : view === "calendar" && items.length > 0 ? (
          <DatesCalendar items={items} today={today} />
        ) : (
          <RaceTimeline
            steps={steps.map((step) =>
              step.id === "registration" && open ? { ...step, detail: open } : step,
            )}
          />
        )}
      </div>
    </Section>
  );
}

function DatesCalendar({
  items,
  today,
}: {
  items: ReturnType<typeof calendarItems>;
  today: string;
}) {
  const [month, setMonth] = useState(() => openingMonth(items, today));
  const months = items.flatMap((item) => [item.start.slice(0, 7), item.end.slice(0, 7)]).sort();
  return (
    <MonthCalendar
      items={items}
      month={month}
      onMonthChange={setMonth}
      minMonth={months[0]}
      maxMonth={months.at(-1)}
    />
  );
}

import { Timeline, VisuallyHidden } from "@mantine/core";
import type { ReactNode } from "react";
import classes from "./race-timeline.module.css";

type State = "done" | "now" | "coming";

export interface TimelinePoint {
  id: string;
  title: string;
  /** Its own dates or time: "10 to 12 Dec", "05:45". */
  text: string;
  done?: boolean;
  /** One block per day, filled on the days this point covers. `text` must say the same in words. */
  days?: { date: string; on: boolean }[];
}
export interface TimelineStep {
  id: string;
  title: string;
  /** "10 to 14 December" */
  date: string;
  state: State;
  detail?: ReactNode;
  points?: TimelinePoint[];
}

const STATE_LABELS: Record<State, string> = { done: "Done", now: "Now", coming: "Coming" };

export function RaceTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <Timeline role="list" bulletSize={15} lineWidth={3} classNames={classes}>
      {steps.map((step) => (
        <Timeline.Item key={step.id} role="listitem" data-state={step.state} title={step.date}>
          <VisuallyHidden>{STATE_LABELS[step.state]}: </VisuallyHidden>
          {step.title}
          {step.detail && <div className={classes.detail}>{step.detail}</div>}
          {step.points && step.points.length > 0 && (
            <ul className={classes.points}>
              {step.points.map((point) => (
                <li key={point.id} data-done={point.done || undefined}>
                  <span className={classes.point}>
                    <span>{point.title}</span>
                    <span>{point.text}</span>
                  </span>
                  {point.days && (
                    <span className={classes.days} aria-hidden>
                      {point.days.map((day) => (
                        <i key={day.date} data-on={day.on || undefined} />
                      ))}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Timeline.Item>
      ))}
    </Timeline>
  );
}

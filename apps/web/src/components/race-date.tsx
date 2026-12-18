import { VisuallyHidden } from "@mantine/core";
import type { EventStatus } from "@runify/validation";
import dayjs from "dayjs";
import { formatDates } from "@/lib/format";
import classes from "./race-date.module.css";

interface Props {
  startDate: string | null;
  endDate: string | null;
  eventStatus: EventStatus;
}

/** Start-number style date for race cards. Struck through when the date no longer holds. */
export function RaceDate({ startDate, endDate, eventStatus }: Props) {
  const date = startDate ? dayjs(startDate) : null;
  const off = eventStatus !== "scheduled" && date !== null;
  return (
    <div className={`${classes.bib} ${off ? classes.off : ""}`}>
      <VisuallyHidden>{formatDates(startDate, endDate)}</VisuallyHidden>
      <div aria-hidden>
        <div className={classes.month}>{date ? date.format("MMM") : "Date"}</div>
        <div className={classes.day} style={date ? undefined : { fontSize: 18 }}>
          {date ? date.format("D") : "TBA"}
        </div>
        <div className={classes.year}>{date ? date.format("YYYY") : "\u00a0"}</div>
      </div>
    </div>
  );
}

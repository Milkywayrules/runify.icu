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

/** Date block for race rows. Struck through when the date no longer holds. */
export function RaceDate({ startDate, endDate, eventStatus }: Props) {
  const date = startDate ? dayjs(startDate) : null;
  const off = eventStatus !== "scheduled" && date !== null;
  return (
    <div className={`${classes.mark} ${off ? classes.off : ""}`}>
      <VisuallyHidden>{formatDates(startDate, endDate)}</VisuallyHidden>
      <div aria-hidden>
        {date ? (
          <>
            <span className={classes.small}>{date.format("ddd")}</span>
            <span className={classes.day}>{date.format("D")}</span>
            <span className={classes.small}>{date.format("MMM")}</span>
          </>
        ) : (
          <>
            <span className={classes.small}>Date</span>
            <span className={classes.tba}>TBA</span>
          </>
        )}
      </div>
    </div>
  );
}

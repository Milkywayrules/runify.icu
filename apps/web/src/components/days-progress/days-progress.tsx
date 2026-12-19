import classes from "./days-progress.module.css";

interface Props {
  /** Whole days until race day; 0 on the day itself. */
  days: number;
  /** Only the bar, where the days are already written next to it. */
  barOnly?: boolean;
  /** How many days before the race the bar starts to fill. */
  span?: number;
}

export function DaysProgress({ days, barOnly, span = 110 }: Props) {
  const filled = Math.min(100, Math.max(6, 100 - (days / Math.max(1, span)) * 100));
  return (
    <div>
      {!barOnly && (
        <p className={classes.text}>
          {days > 0 ? (
            <>
              <span className={classes.number}>{days}</span>{" "}
              <strong>{days === 1 ? "day" : "days"} to train</strong>
            </>
          ) : (
            <span className={classes.number}>Today</span>
          )}
        </p>
      )}
      <div className={classes.track} aria-hidden>
        <div className={classes.fill} style={{ width: `${filled.toFixed(0)}%` }} />
      </div>
    </div>
  );
}

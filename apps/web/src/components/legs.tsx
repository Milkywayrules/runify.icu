import type { Leg } from "@runify/validation";
import { IconBike, IconRun, IconSwimming } from "@tabler/icons-react";
import { DISCIPLINE_LABELS, formatDistance } from "@/lib/format";
import classes from "./legs.module.css";

const ICONS = { swim: IconSwimming, bike: IconBike, run: IconRun };

/** Multisport legs in race order. */
export function Legs({ legs }: { legs: Leg[] }) {
  return (
    <ol className={classes.legs}>
      {legs.map((leg, index) => {
        const Icon = ICONS[leg.discipline];
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: legs are an ordered list without ids
          <li key={index} className={classes.leg}>
            <Icon size={20} stroke={2} aria-hidden />
            <span>
              {DISCIPLINE_LABELS[leg.discipline]}{" "}
              <span className={classes.distance}>{formatDistance(leg.distanceMeters)}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

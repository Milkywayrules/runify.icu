import type { Banner, Sport } from "@runify/validation";
import { RaceBanner } from "@/components/race-banner";
import { Stamp, type StampProps } from "./stamp";
import classes from "./stamp.module.css";

interface Props extends StampProps {
  sport: Sport;
  banner: Banner | null;
  picture?: string | null;
  /** For the top of a race page: square corners, and tall enough to hold the stamp. */
  edge?: boolean;
}

/** The stamp across a faded banner. It keeps its own room above and below, so nothing cuts it off. */
export function StampedBanner({ sport, banner, picture, edge, ...stamp }: Props) {
  return (
    <div className={classes.stamped} data-edge={edge || undefined}>
      <div className={classes.ground}>
        <RaceBanner
          name={stamp.title}
          sport={sport}
          banner={banner}
          picture={picture}
          size={edge ? "hero" : "tall"}
          edge={edge}
          faded
          hideName
          decorative
        />
        <div className={classes.over}>
          <Stamp {...stamp} />
        </div>
      </div>
    </div>
  );
}

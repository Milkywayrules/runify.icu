import classes from "./flag.module.css";

const names = new Intl.DisplayNames("en", { type: "region" });

interface Props {
  /** Two letters, as stored on a race. */
  country: string;
  /** Set when the country is written next to it. */
  decorative?: boolean;
}

/** The files in public/flags are copied from the package country-flag-icons, 3x2. */
export function Flag({ country, decorative }: Props) {
  const code = country.toUpperCase();
  return (
    // biome-ignore lint/performance/noImgElement: a 300 byte SVG gains nothing from next/image
    <img
      src={`/flags/${code}.svg`}
      alt={decorative ? "" : (names.of(code) ?? code)}
      width={21}
      height={14}
      loading="lazy"
      className={classes.flag}
      // Server and browser may know a country by slightly different names.
      suppressHydrationWarning
    />
  );
}

import { Anchor, Card, Stack, UnstyledButton } from "@mantine/core";
import type { EditionDetail } from "@runify/validation";
import { IconMapPin } from "@tabler/icons-react";
import { useState } from "react";
import { Flag } from "@/components/flag";
import { formatPlace } from "@/lib/format";
import classes from "./race-page.module.css";
import { Facts, Section } from "./section";

const countries = new Intl.DisplayNames("en", { type: "region" });

export const hasPlace = (race: EditionDetail) =>
  Boolean(race.venue || race.city || race.province || race.mapEmbedUrl);

export function PlaceSection({ race }: { race: EditionDetail }) {
  const [shown, setShown] = useState(false);
  const city = formatPlace(race);
  const country = countries.of(race.country) ?? race.country;
  const search = [race.venue, city, country].filter(Boolean).join(", ");
  return (
    <Section id="place" title="Place">
      <Stack gap={10} className={classes.narrow}>
        {race.mapEmbedUrl &&
          (shown ? (
            <iframe
              src={race.mapEmbedUrl}
              title={`Map of ${race.venue ?? city ?? race.title}`}
              className={classes.map}
              sandbox="allow-scripts allow-same-origin allow-popups"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <UnstyledButton
              className={`${classes.map} ${classes.showMap}`}
              onClick={() => setShown(true)}
            >
              <IconMapPin size={22} aria-hidden />
              Show the map
            </UnstyledButton>
          ))}
        <Card>
          <Facts
            rows={[
              ["Venue", race.venue],
              ["City", city],
              [
                "Country",
                <span key="country" suppressHydrationWarning>
                  <Flag country={race.country} decorative /> {country}
                </span>,
              ],
            ]}
          />
        </Card>
        <Anchor
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(search)}`}
          target="_blank"
          rel="noopener noreferrer"
          fw={700}
          className={classes.mapsLink}
        >
          Open in Google Maps
        </Anchor>
      </Stack>
    </Section>
  );
}

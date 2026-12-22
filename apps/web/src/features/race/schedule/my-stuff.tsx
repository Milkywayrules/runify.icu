import { Stack, Title } from "@mantine/core";
import type { EditionDetail } from "@runify/validation";
import { ArchiveActions, EntryParts } from "./entry-parts";
import { useMyEntries } from "./use-entries";

/**
 * Everything the runner keeps for one race, one block per saved distance. Nothing without one.
 * The race page puts the stamp of the first finished distance on its banner, so it is left out here.
 */
export function MyStuff({ edition }: { edition: Pick<EditionDetail, "id"> }) {
  const { entries } = useMyEntries(edition.id);
  if (entries.length === 0) return null;
  const onBanner = entries.find((entry) => entry.finishSeconds !== null);
  return (
    <Stack gap="xl">
      {entries.map((entry) => (
        <section key={entry.id} aria-label={`My stuff for ${entry.row.name}`}>
          <Title order={3} mb="xs">
            {entry.row.name}
          </Title>
          {entry.hubVisibility === "archived" ? (
            <ArchiveActions entry={entry} />
          ) : (
            <EntryParts entry={entry} showStamp={entry !== onBanner} />
          )}
        </section>
      ))}
    </Stack>
  );
}

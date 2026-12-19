import { Anchor, Text } from "@mantine/core";
import type { ScheduleEntry } from "@runify/validation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Sheet } from "@/components/sheet";
import { EntrySheetContent } from "../entry-sheet-content";
import { EntryDate, EntryWords } from "./entry-words";
import classes from "./my-races.module.css";
import { whenOf } from "./words";

interface Props {
  /** Null closes the sheet. */
  entry: ScheduleEntry | null;
  onClose: () => void;
}

/** Everything of the runner's own for one saved race, without leaving the page. */
export function EntrySheet({ entry, onClose }: Props) {
  // Keeps the content in place while the sheet slides away.
  const [last, setLast] = useState(entry);
  useEffect(() => {
    if (entry) setLast(entry);
  }, [entry]);
  const shown = entry ?? last;
  return (
    <Sheet opened={entry !== null} onClose={onClose} title={shown?.edition.title ?? ""}>
      {shown && (
        <>
          <Text fw={600}>{shown.row.name}</Text>
          <Text c="dimmed">
            <EntryDate entry={shown}>{whenOf(shown)}</EntryDate>
          </Text>
          <EntryWords entry={shown} />
          {shown.listed ? (
            <Anchor
              component={Link}
              href={`/races/${shown.edition.slug}`}
              className={classes.raceLink}
            >
              Open the race page
            </Anchor>
          ) : (
            <Text size="sm" c="dimmed" mt={4}>
              The race page is gone. Your own things stay here.
            </Text>
          )}
          <EntrySheetContent entry={shown} />
        </>
      )}
    </Sheet>
  );
}

import { Anchor, Card, Stack, Title } from "@mantine/core";
import type { ScheduleEntry } from "@runify/validation";
import Link from "next/link";
import { EmptyState } from "@/components/states";
import { ArchiveActions } from "../entry-parts";
import { EntryList } from "./entry-list";

interface Props {
  entries: ScheduleEntry[];
  today: string;
  onOpen: (entry: ScheduleEntry) => void;
}

export function Archive({ entries, today, onOpen }: Props) {
  return (
    <Stack gap="md">
      <div>
        <Anchor component={Link} href="/my-races" fw={700}>
          Back to My races
        </Anchor>
        <Title order={1} mt="xs">
          Archived races
        </Title>
      </div>
      {entries.length === 0 ? (
        <EmptyState title="Nothing archived">
          Archive a race you are done with. It leaves My races and your calendar link, and you can
          bring it back from here.
        </EmptyState>
      ) : (
        entries.map((entry) => (
          <Card key={entry.id} pt={5}>
            <EntryList
              entries={[entry]}
              today={today}
              year={Number(today.slice(0, 4))}
              onOpen={onOpen}
            />
            <div data-plain>
              <ArchiveActions entry={entry} />
            </div>
          </Card>
        ))
      )}
    </Stack>
  );
}

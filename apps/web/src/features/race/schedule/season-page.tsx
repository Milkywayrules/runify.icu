import { Button, Center, Loader, SegmentedControl, Stack, Text, Title } from "@mantine/core";
import type { HubVisibility, ScheduleEntry } from "@runify/validation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/states";
import { api, unwrap } from "@/lib/api";
import { CalendarFeedPanel } from "./calendar-feed";
import { EntryRow } from "./entry-row";
import { entriesKey, summaryKey } from "./keys";
import classes from "./season.module.css";
import { SeasonFees, SeasonOverview } from "./season-overview";

const UNDATED = "Date to be announced";

function groupByMonth(entries: ScheduleEntry[]) {
  const groups = new Map<string, ScheduleEntry[]>();
  for (const entry of entries) {
    const start = entry.edition.startDate;
    const label = start ? dayjs(start).format("MMMM YYYY") : UNDATED;
    groups.set(label, [...(groups.get(label) ?? []), entry]);
  }
  return [...groups];
}

export function SeasonPage() {
  const [visibility, setVisibility] = useState<HubVisibility>("active");
  const active = visibility === "active";

  const list = useQuery({
    queryKey: entriesKey(visibility),
    queryFn: () => unwrap(api.race.schedule.get({ query: { visibility } })),
    placeholderData: keepPreviousData,
  });
  const summary = useQuery({
    queryKey: summaryKey,
    queryFn: () => unwrap(api.race.schedule.summary.get()),
    enabled: active,
  });

  const entries = list.data;
  const closing = new Map(summary.data?.deadlines.map((d) => [d.entryId, d.daysUntil]));

  return (
    <Stack gap="lg" maw={860} mx="auto">
      <Title order={1}>My season</Title>

      {active && summary.data && entries && (
        <SeasonOverview summary={summary.data} entries={entries} />
      )}

      <SegmentedControl
        aria-label="Which entries to show"
        w="fit-content"
        value={visibility}
        onChange={(value) => setVisibility(value === "archived" ? "archived" : "active")}
        data={[
          { value: "active", label: "Active" },
          { value: "archived", label: "Archived" },
        ]}
      />

      {list.error && !entries ? (
        <ErrorState error={list.error} retry={() => list.refetch()} />
      ) : !entries ? (
        <Center mih={200}>
          <Loader aria-label="Loading your season" />
        </Center>
      ) : entries.length === 0 ? (
        active ? (
          <EmptyState
            title="Your season is empty"
            action={
              <Button component={Link} href="/races">
                Browse races
              </Button>
            }
          >
            Open a race, pick a category and choose Add to my season. Dates, clashes and
            registration deadlines show up here.
          </EmptyState>
        ) : (
          <EmptyState title="Nothing archived">
            Archive races you are done with to keep your season tidy. You can restore them here.
          </EmptyState>
        )
      ) : (
        <Stack gap="lg" style={{ opacity: list.isPlaceholderData ? 0.6 : 1 }}>
          <div className={classes.course}>
            {groupByMonth(entries).map(([month, group]) => (
              <section key={month} aria-label={month}>
                <Title order={2} size="h3" className={classes.month}>
                  {month}
                </Title>
                <ul className={classes.list}>
                  {group.map((entry) => (
                    <li
                      key={entry.id}
                      className={classes.entry}
                      data-main={entry.priority === "A" || undefined}
                      data-off={entry.edition.eventStatus !== "scheduled" || undefined}
                    >
                      <EntryRow entry={entry} closesInDays={closing.get(entry.id) ?? null} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          {active && (
            <Text size="sm" c="dimmed">
              Archived races leave your calendar feed and warnings. Delete is available from the
              Archived tab.
            </Text>
          )}
        </Stack>
      )}

      {active && summary.data && <SeasonFees fees={summary.data.fees} />}

      <CalendarFeedPanel />
    </Stack>
  );
}

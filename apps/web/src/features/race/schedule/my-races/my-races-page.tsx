import { Button, Center, Loader, NativeSelect, Stack, Text, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import type { ScheduleEntry } from "@runify/validation";
import { IconCalendarEvent, IconLayoutGrid, IconList } from "@tabler/icons-react";
import dayjs from "dayjs";
import Link from "next/link";
import { useRouter } from "next/router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { AskCard } from "@/components/ask-card";
import { EmptyState, ErrorState } from "@/components/states";
import { useView, ViewSwitch } from "@/components/view-switch";
import { YearLine } from "@/components/year-line";
import { jakartaToday } from "@/lib/today";
import { Archive } from "./archive";
import { EntryCalendar } from "./entry-calendar";
import { EntryCards } from "./entry-cards";
import { EntryList } from "./entry-list";
import { EntrySheet } from "./entry-sheet";
import classes from "./my-races.module.css";
import { SeasonFacts } from "./season-facts";
import { useSeason } from "./use-season";
import { clashText } from "./words";
import {
  byMonth,
  deadlinesOf,
  defaultYear,
  feesOf,
  firstDayOf,
  splitYear,
  stageOf,
  yearOf,
  yearsOf,
} from "./year";

const VIEWS = ["list", "cards", "calendar"] as const;

export function MyRacesPage() {
  const router = useRouter();
  const { active, archived, clashes } = useSeason();
  const [openId, setOpenId] = useState<string | null>(null);
  const today = jakartaToday();
  const entries = active.data;
  const all = entries && archived.data && [...entries, ...archived.data];

  // A link from the inbox names one race. It leaves the address before the sheet opens, because the
  // sheet adds its own step to the browser history.
  const asked = typeof router.query.race === "string" ? router.query.race : null;
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!asked) handled.current = null;
    if (!asked || !all || handled.current === asked) return;
    handled.current = asked;
    const entry = all.find((e) => e.id === asked);
    const { race: _, ...query } = router.query;
    const year = entry && yearOf(entry);
    if (year) query.year = String(year);
    router.replace({ query }, undefined, { shallow: true, scroll: false }).then(() => {
      if (entry) setOpenId(entry.id);
      else notifications.show({ message: "That race is not in My races any more." });
    });
  }, [asked, all, router]);

  if (!entries || !router.isReady) {
    if (active.error) return <ErrorState error={active.error} retry={() => active.refetch()} />;
    return (
      <Center mih={240}>
        <Loader aria-label="Loading your races" />
      </Center>
    );
  }

  const open = (entry: ScheduleEntry) => setOpenId(entry.id);
  const year = Number(router.query.year) || defaultYear(entries, today);
  return (
    <div className={classes.page}>
      {router.query.archived ? (
        archived.data ? (
          <Archive entries={archived.data} today={today} onOpen={open} />
        ) : (
          archived.error && <ErrorState error={archived.error} retry={() => archived.refetch()} />
        )
      ) : (
        <Year
          key={year}
          year={year}
          today={today}
          entries={entries}
          archived={archived.data?.length ?? 0}
          clashes={clashes}
          onOpen={open}
        />
      )}
      <EntrySheet
        entry={all?.find((entry) => entry.id === openId) ?? null}
        onClose={() => setOpenId(null)}
      />
    </div>
  );
}

interface YearProps {
  year: number;
  today: string;
  entries: ScheduleEntry[];
  archived: number;
  clashes: ReturnType<typeof useSeason>["clashes"];
  onOpen: (entry: ScheduleEntry) => void;
}

function Year({ year, today, entries, archived, clashes, onOpen }: YearProps) {
  const router = useRouter();
  const [view, setView] = useView("runify-my-races", VIEWS, "list");
  const { all, coming, done, off, undated } = splitYear(entries, year, today);
  const deadlines = deadlinesOf([...coming, ...undated], today);
  const toCheck = clashes.flatMap((clash) => {
    const text = clashText(clash, entries, today, year);
    return text && yearOf(text.first) === year ? [text] : [];
  });
  // The year in the address can be one without races.
  const years = [...new Set([...yearsOf(entries, today), year])].sort((a, b) => a - b);
  const shared = { today, year, onOpen };
  const Entries = view === "cards" ? EntryCards : EntryList;

  return (
    <Stack gap="lg">
      <div>
        <Title order={1}>My races</Title>
        <div className={classes.year}>
          <YearLine
            year={year}
            races={all.flatMap((entry) =>
              firstDayOf(entry) && !off.includes(entry)
                ? [
                    {
                      id: entry.id,
                      date: firstDayOf(entry) as string,
                      title: entry.edition.title,
                      finished: stageOf(entry, today) === "done" && entry.runnerStatus !== "dnf",
                    },
                  ]
                : [],
            )}
          />
          <NativeSelect
            aria-label="Year"
            className={classes.pick}
            value={year}
            data={years.map(String)}
            onChange={(event) =>
              router.replace({ query: { year: event.currentTarget.value } }, undefined, {
                shallow: true,
                scroll: false,
              })
            }
          />
        </div>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          title="No races saved yet"
          action={
            <Button component={Link} href="/races">
              Find a race
            </Button>
          }
        >
          Open a race and press Add to my races. Its dates, your finish time and your files then
          live here.
        </EmptyState>
      ) : (
        <>
          {toCheck.length > 0 && (
            <AskCard
              title={toCheck.length === 1 ? (toCheck[0]?.title ?? "") : `${toCheck.length} clashes`}
            >
              {toCheck.length === 1
                ? toCheck[0]?.text
                : toCheck.map(({ title, text }) => (
                    <p key={title + text} style={{ margin: "6px 0 0" }}>
                      <b>{title}.</b> {text}
                    </p>
                  ))}
            </AskCard>
          )}
          <ViewSwitch
            label="Layout of your races"
            value={view}
            onChange={setView}
            options={[
              { value: "list", label: "List", icon: IconList },
              { value: "cards", label: "Cards", icon: IconLayoutGrid },
              { value: "calendar", label: "Calendar", icon: IconCalendarEvent },
            ]}
          />
          {view === "calendar" ? (
            <EntryCalendar entries={all} {...shared} />
          ) : coming.length > 0 ? (
            <section aria-label="Coming races">
              {byMonth(coming).map(([month, group]) => (
                <div key={month}>
                  <h2 className={classes.month}>{dayjs(`${month}-01`).format("MMMM")}</h2>
                  <Entries entries={group} {...shared} />
                </div>
              ))}
            </section>
          ) : (
            <Text c="dimmed">
              {year < Number(today.slice(0, 4))
                ? "This year is over."
                : `Nothing to come in ${year}.`}
            </Text>
          )}
          <Group title="No date yet" entries={undated}>
            <Entries entries={undated} {...shared} />
          </Group>
          <Group title="Finished" count={`${done.length} in ${year}`} entries={done}>
            <Entries entries={done} {...shared} />
          </Group>
          <Group title="Not run" entries={off}>
            <EntryList entries={off} {...shared} />
          </Group>
        </>
      )}
      <SeasonFacts
        year={year}
        today={today}
        coming={coming}
        deadlines={deadlines}
        fees={feesOf(all)}
        archived={archived}
      />
    </Stack>
  );
}

function Group({
  title,
  count,
  entries,
  children,
}: {
  title: string;
  count?: string;
  entries: ScheduleEntry[];
  children: ReactNode;
}) {
  if (entries.length === 0) return null;
  return (
    <section>
      <div className={classes.heading}>
        <Title order={2}>{title}</Title>
        {count && <span className={classes.meta}>{count}</span>}
      </div>
      {children}
    </section>
  );
}

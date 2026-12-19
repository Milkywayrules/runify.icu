import { Text } from "@mantine/core";
import type { CatalogQuery, EditionListItem } from "@runify/validation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useState } from "react";
import { type CalendarItem, MonthCalendar, shiftMonth } from "@/components/month-calendar";
import { ErrorState } from "@/components/states";
import { api, unwrap } from "@/lib/api";
import { jakartaToday } from "@/lib/today";
import { RaceCards } from "./race-cards";
import { catalogKey } from "./search";

const LIMIT = 100;

function toItem(race: EditionListItem): CalendarItem[] {
  if (!race.startDate) return [];
  return [
    {
      id: race.id,
      label: race.title,
      start: race.startDate,
      end: race.endDate ?? race.startDate,
      tone: race.eventStatus === "scheduled" ? "race" : "closed",
      href: `/races/${race.slug}`,
    },
  ];
}
const firstMonth = (race: EditionListItem) => race.startDate?.slice(0, 7) ?? race.expectedMonth;
const lastMonth = (race: EditionListItem) =>
  (race.endDate ?? race.startDate)?.slice(0, 7) ?? race.expectedMonth;

/** Race days by month. The other filters still count; the calendar itself replaces the month range. */
export function RaceCalendar({
  query,
  startMonth,
}: {
  query: CatalogQuery;
  /** Where the list begins, so the first month shown is not an empty one. */
  startMonth: string | undefined;
}) {
  const [month, setMonth] = useState(query.from ?? startMonth ?? jakartaToday().slice(0, 7));
  const { q, sport, city } = query;
  // The months next to it are there to swipe to, so they are loaded along.
  const asked = {
    q,
    sport,
    city,
    from: shiftMonth(month, -1),
    to: shiftMonth(month, 1),
    includePast: true,
    sort: "date" as const,
    page: 1,
    pageSize: LIMIT,
  };
  const races = useQuery({
    queryKey: [...catalogKey, "calendar", asked],
    queryFn: () => unwrap(api.race.catalog.get({ query: asked })),
    placeholderData: keepPreviousData,
  });
  if (races.error && !races.data)
    return <ErrorState error={races.error} retry={() => races.refetch()} />;

  const items = races.data?.items ?? [];
  const shown = items.filter((race) => {
    const from = firstMonth(race);
    const to = lastMonth(race);
    return from && to && from <= month && to >= month;
  });
  const name = dayjs(`${month}-01`).format("MMMM YYYY");
  return (
    <div>
      <MonthCalendar items={items.flatMap(toItem)} month={month} onMonthChange={setMonth} />
      <div aria-live="polite" aria-busy={races.isFetching}>
        {shown.length > 0 ? (
          <RaceCards races={shown} view="list" label={`Races in ${name}`} />
        ) : (
          <Text c="dimmed">{races.isFetching ? "Loading races" : `No races in ${name}.`}</Text>
        )}
        {races.data && races.data.total > LIMIT && (
          <Text c="dimmed" mt="sm">
            There are more races around {name} than fit here. Filter by sport or city to see them
            all.
          </Text>
        )}
      </div>
    </div>
  );
}

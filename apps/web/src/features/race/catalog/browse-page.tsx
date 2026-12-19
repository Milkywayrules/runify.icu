import {
  Button,
  Center,
  Group,
  Loader,
  Pagination,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { MonthPickerInput } from "@mantine/dates";
import { useDebouncedCallback, useDisclosure } from "@mantine/hooks";
import {
  CATALOG_SORTS,
  type CatalogQuery,
  type EditionListItem,
  type Page,
  SPORTS,
} from "@runify/validation";
import { IconAdjustmentsHorizontal } from "@tabler/icons-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import Head from "next/head";
import { useRouter } from "next/router";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/states";
import { api, unwrap } from "@/lib/api";
import { SPORT_LABELS } from "@/lib/format";
import classes from "./browse.module.css";
import { RaceListItem } from "./race-list-item";
import { catalogKey, hasFilters, parseCatalogQuery, toUrlQuery } from "./search";

export interface BrowseProps {
  initialQuery: CatalogQuery;
  initial: Page<EditionListItem> | null;
  initialCities: string[] | null;
}

const SORT_LABELS: Record<(typeof CATALOG_SORTS)[number], string> = {
  date: "Date, soonest first",
  title: "Title, A to Z",
};
const monthValue = (month: string | undefined) => (month ? `${month}-01` : null);

function byMonth(races: EditionListItem[], grouped: boolean): [string, EditionListItem[]][] {
  if (!grouped) return [["Races", races]];
  const groups = new Map<string, EditionListItem[]>();
  for (const race of races) {
    const month = race.startDate
      ? dayjs(race.startDate).format("MMMM YYYY")
      : "Date to be announced";
    groups.set(month, [...(groups.get(month) ?? []), race]);
  }
  return [...groups];
}

export function BrowsePage({ initialQuery, initial, initialCities }: BrowseProps) {
  const router = useRouter();
  const query = parseCatalogQuery(router.query);
  const [q, setQ] = useState(query.q ?? "");
  const fromServer = JSON.stringify(query) === JSON.stringify(initialQuery);

  const list = useQuery({
    queryKey: [...catalogKey, "list", query],
    queryFn: () => unwrap(api.race.catalog.get({ query: query })),
    initialData: fromServer ? (initial ?? undefined) : undefined,
    placeholderData: keepPreviousData,
  });
  const cities = useQuery({
    queryKey: [...catalogKey, "cities"],
    queryFn: () => unwrap(api.race.catalog.cities.get()),
    initialData: initialCities ?? undefined,
    staleTime: 5 * 60_000,
  });

  function go(change: Partial<CatalogQuery>) {
    const next = { ...query, page: 1, ...change };
    return router.push({ pathname: "/races", query: toUrlQuery(next) }, undefined, {
      shallow: true,
      scroll: false,
    });
  }
  const search = useDebouncedCallback((text: string) => go({ q: text.trim() || undefined }), 350);

  const data = list.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const refreshing = list.isPlaceholderData;
  const [showFilters, filters] = useDisclosure(false);
  const active = Object.keys(toUrlQuery(query)).filter((k) => k !== "q" && k !== "page").length;

  return (
    <Stack gap="lg">
      <Head>
        <title>Races · runify.icu</title>
        <meta
          name="description"
          content="Find running, trail, triathlon and other endurance races in Indonesia, with dates, distances, fees and registration windows."
        />
        <link rel="canonical" href="/races" />
      </Head>
      <Stack gap={4}>
        <Title order={1}>Races</Title>
        <Text c="dimmed" maw={640}>
          Running, trail and triathlon across Indonesia. Add the ones you plan to do to your season.
        </Text>
      </Stack>

      <Stack
        component="form"
        role="search"
        aria-label="Filter races"
        gap="sm"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className={classes.search}>
          <TextInput
            label="Search"
            placeholder="Race name, city or organiser"
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.currentTarget.value);
              search(e.currentTarget.value);
            }}
          />
          <Button
            variant="default"
            className={classes.toggle}
            leftSection={<IconAdjustmentsHorizontal size={20} aria-hidden />}
            aria-expanded={showFilters}
            aria-controls="race-filters"
            onClick={filters.toggle}
          >
            {active > 0 ? `Filters (${active})` : "Filters"}
          </Button>
        </div>
        <Stack
          id="race-filters"
          gap="sm"
          className={classes.filters}
          data-open={showFilters || undefined}
        >
          <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
            <Select
              label="Sport"
              placeholder="All sports"
              clearable
              data={SPORTS.map((value) => ({ value, label: SPORT_LABELS[value] }))}
              value={query.sport ?? null}
              onChange={(value) => go({ sport: SPORTS.find((s) => s === value) })}
            />
            <Select
              label="City"
              placeholder="All cities"
              clearable
              searchable
              nothingFoundMessage="No such city"
              data={cities.data ?? []}
              value={query.city ?? null}
              onChange={(value) => go({ city: value ?? undefined })}
            />
            <MonthPickerInput
              label="From month"
              placeholder="Any"
              clearable
              valueFormat="MMM YYYY"
              value={monthValue(query.from)}
              onChange={(value) => go({ from: value ? dayjs(value).format("YYYY-MM") : undefined })}
            />
            <MonthPickerInput
              label="To month"
              placeholder="Any"
              clearable
              valueFormat="MMM YYYY"
              value={monthValue(query.to)}
              onChange={(value) => go({ to: value ? dayjs(value).format("YYYY-MM") : undefined })}
            />
          </SimpleGrid>
          <Group justify="space-between" align="flex-end">
            <Group align="flex-end" gap="md">
              <Select
                label="Sort by"
                allowDeselect={false}
                data={CATALOG_SORTS.map((value) => ({ value, label: SORT_LABELS[value] }))}
                value={query.sort}
                onChange={(value) => go({ sort: CATALOG_SORTS.find((s) => s === value) ?? "date" })}
                w={190}
              />
              <Switch
                label="Include past races"
                checked={query.includePast}
                onChange={(e) => go({ includePast: e.currentTarget.checked })}
                pb={8}
              />
            </Group>
            <Button
              variant="default"
              disabled={!hasFilters(query)}
              onClick={() => {
                setQ("");
                router.push("/races", undefined, { shallow: true, scroll: false });
              }}
            >
              Reset filters
            </Button>
          </Group>
        </Stack>
      </Stack>

      <div aria-live="polite" aria-busy={refreshing}>
        {list.error && !data ? (
          <ErrorState error={list.error} retry={() => list.refetch()} />
        ) : !data ? (
          <Center mih={200}>
            <Loader aria-label="Loading races" />
          </Center>
        ) : data.items.length === 0 ? (
          hasFilters(query) ? (
            <EmptyState
              title="No races match these filters"
              action={
                <Button
                  variant="light"
                  onClick={() => {
                    setQ("");
                    router.push("/races", undefined, { shallow: true, scroll: false });
                  }}
                >
                  Reset filters
                </Button>
              }
            >
              Try a wider month range, another city, or include past races.
            </EmptyState>
          ) : (
            <EmptyState title="No races are listed yet">
              Race admins are still adding races. Check back soon.
            </EmptyState>
          )
        ) : (
          <Stack gap="md" style={{ opacity: refreshing ? 0.6 : 1 }}>
            <Text size="sm" c="dimmed">
              {data.total === 1 ? "1 race" : `${data.total} races`}
              {pages > 1 && `, page ${data.page} of ${pages}`}
            </Text>
            {byMonth(data.items, query.sort === "date").map(([month, races]) => (
              <section key={month} aria-label={month}>
                {query.sort === "date" && (
                  <Title order={2} size="h3" className={classes.month}>
                    {month}
                  </Title>
                )}
                <ul className={classes.list}>
                  {races.map((race) => (
                    <RaceListItem key={race.id} race={race} />
                  ))}
                </ul>
              </section>
            ))}
          </Stack>
        )}
      </div>

      {data && pages > 1 && (
        <Group justify="center">
          <Pagination
            value={data.page}
            onChange={(page) => go({ page })}
            total={pages}
            size="sm"
            siblings={0}
          />
        </Group>
      )}
    </Stack>
  );
}

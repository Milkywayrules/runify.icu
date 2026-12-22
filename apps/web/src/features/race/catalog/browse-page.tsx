import {
  Button,
  Center,
  Group,
  Loader,
  Pagination,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useDebouncedCallback } from "@mantine/hooks";
import type { CatalogQuery, EditionListItem, Page } from "@runify/validation";
import {
  IconAdjustmentsHorizontal,
  IconCalendarMonth,
  IconLayoutGrid,
  IconList,
  IconPhoto,
} from "@tabler/icons-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Head from "next/head";
import { useRouter } from "next/router";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/states";
import { useView, ViewSwitch } from "@/components/view-switch";
import { api, unwrap } from "@/lib/api";
import classes from "./browse.module.css";
import { RaceCalendar } from "./race-calendar";
import { RaceCards } from "./race-cards";
import { FilterFields, FilterSheet } from "./race-filters";
import { catalogKey, countFilters, NO_FILTERS, parseCatalogQuery, toUrlQuery } from "./search";

export interface BrowseProps {
  initialQuery: CatalogQuery;
  initial: Page<EditionListItem> | null;
  initialCities: string[] | null;
}

const VIEWS = ["list", "grid", "photo", "calendar"] as const;
const VIEW_OPTIONS = [
  { value: "list", label: "List", icon: IconList },
  { value: "grid", label: "Grid", icon: IconLayoutGrid },
  { value: "photo", label: "Photo", icon: IconPhoto },
  { value: "calendar", label: "Calendar", icon: IconCalendarMonth },
] satisfies { value: (typeof VIEWS)[number]; label: string; icon: unknown }[];

export function BrowsePage({ initialQuery, initial, initialCities }: BrowseProps) {
  const router = useRouter();
  const query = parseCatalogQuery(router.query);
  const [q, setQ] = useState(query.q ?? "");
  const [view, setView] = useView("runify-races-view", VIEWS, "photo");
  const [filtering, setFiltering] = useState(false);
  const fromServer = JSON.stringify(query) === JSON.stringify(initialQuery);

  const list = useQuery({
    queryKey: [...catalogKey, "list", query],
    queryFn: () => unwrap(api.race.catalog.get({ query })),
    initialData: fromServer ? (initial ?? undefined) : undefined,
    placeholderData: keepPreviousData,
  });
  const cities = useQuery({
    queryKey: [...catalogKey, "cities"],
    queryFn: () => unwrap(api.race.catalog.cities.get()),
    initialData: initialCities ?? undefined,
    staleTime: 5 * 60_000,
  });

  const url = (next: CatalogQuery) => ({ pathname: "/races", query: toUrlQuery(next) });
  const quiet = { shallow: true, scroll: false };
  const go = (change: Partial<CatalogQuery>) =>
    router.push(url({ ...query, page: 1, ...change }), undefined, quiet);
  const search = useDebouncedCallback((text: string) => go({ q: text.trim() || undefined }), 350);
  const reset = () => {
    setQ("");
    go({ ...NO_FILTERS, q: undefined });
  };

  const data = list.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const active = countFilters(query);
  const narrowed = active > 0 || Boolean(query.q);
  const fields = { query, cities: cities.data ?? [] };

  return (
    <Stack gap="md">
      <Head>
        <title>Races · runify.icu</title>
        <meta
          name="description"
          content="Find running, trail, triathlon and other endurance races in Indonesia, with dates, distances, fees and registration windows."
        />
        <link rel="canonical" href="/races" />
      </Head>
      <div className={classes.head}>
        <Title order={1}>Races</Title>
        <ViewSwitch
          label="Layout of the races"
          value={view}
          onChange={setView}
          options={VIEW_OPTIONS}
          iconsOnly
        />
      </div>

      <Stack
        component="form"
        role="search"
        aria-label="Filter races"
        gap="sm"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className={classes.search}>
          <TextInput
            aria-label="Search"
            placeholder="Race, city or organizer"
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.currentTarget.value);
              search(e.currentTarget.value);
            }}
          />
          <Button
            variant="default"
            className={classes.openSheet}
            leftSection={<IconAdjustmentsHorizontal size={20} aria-hidden />}
            onClick={() => setFiltering(true)}
          >
            {active > 0 ? `Filters (${active})` : "Filters"}
          </Button>
        </div>
        <div className={classes.inline}>
          <FilterFields {...fields} onChange={go} />
          {narrowed && (
            <Button variant="subtle" className={classes.reset} onClick={reset}>
              Reset filters
            </Button>
          )}
        </div>
      </Stack>
      <FilterSheet
        {...fields}
        opened={filtering}
        onClose={() => setFiltering(false)}
        // Takes the place of the sheet's own step in the history, so one press on back undoes it.
        onApply={(next) => router.replace(url({ ...next, page: 1 }), undefined, quiet)}
      />

      {view === "calendar" ? (
        <RaceCalendar
          key={query.from}
          query={query}
          startMonth={data?.items.find((race) => race.startDate)?.startDate?.slice(0, 7)}
        />
      ) : (
        <div aria-live="polite" aria-busy={list.isPlaceholderData}>
          {list.error && !data ? (
            <ErrorState error={list.error} retry={() => list.refetch()} />
          ) : !data ? (
            <Center mih={200}>
              <Loader aria-label="Loading races" />
            </Center>
          ) : data.items.length === 0 ? (
            <NoRaces narrowed={narrowed} reset={reset} />
          ) : (
            <Stack gap="sm" style={{ opacity: list.isPlaceholderData ? 0.6 : 1 }}>
              <Text size="sm" c="dimmed">
                {data.total === 1 ? "1 race" : `${data.total} races`}
                {pages > 1 && `, page ${data.page} of ${pages}`}
              </Text>
              <RaceCards races={data.items} view={view} label="Races" />
            </Stack>
          )}
        </div>
      )}

      {view !== "calendar" && data && pages > 1 && (
        <Group justify="center" mt="md">
          <Pagination
            value={data.page}
            onChange={(page) => go({ page })}
            total={pages}
            siblings={0}
            getControlProps={(control) => ({
              "aria-label": control === "next" ? "Next page" : "Previous page",
            })}
          />
        </Group>
      )}
    </Stack>
  );
}

function NoRaces({ narrowed, reset }: { narrowed: boolean; reset: () => void }) {
  if (!narrowed)
    return (
      <EmptyState title="No races are listed yet">
        Race admins are still adding races. Check back soon.
      </EmptyState>
    );
  return (
    <EmptyState
      title="No races match these filters"
      action={
        <Button variant="light" onClick={reset}>
          Reset filters
        </Button>
      }
    >
      Try a wider month range, another city, or include past races.
    </EmptyState>
  );
}

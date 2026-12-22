import { Button, Center, Loader, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import type { Medal } from "@runify/validation";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { EmptyState, ErrorState } from "@/components/states";
import { api, unwrap } from "@/lib/api";
import { formatDay, formatFinishTime } from "@/lib/format";
import { medalsKey } from "./keys";
import classes from "./my-stuff.module.css";

/** The server sorts the medals, newest first, so the years follow. */
function byYear(medals: Medal[]) {
  const years = new Map<string, Medal[]>();
  for (const medal of medals) {
    const year = medal.startDate.slice(0, 4);
    years.set(year, [...(years.get(year) ?? []), medal]);
  }
  return [...years];
}

export function MedalWall() {
  const medals = useQuery({ queryKey: medalsKey, queryFn: () => unwrap(api.race.medals.get()) });
  return (
    <Stack gap="lg" maw={960} mx="auto">
      <Title order={1}>Medal wall</Title>
      {medals.error && !medals.data ? (
        <ErrorState error={medals.error} retry={() => medals.refetch()} />
      ) : !medals.data ? (
        <Center mih={200}>
          <Loader aria-label="Loading your medals" />
        </Center>
      ) : medals.data.length === 0 ? (
        <EmptyState
          title="No medals yet"
          action={
            <Button component={Link} href="/my-races">
              Go to My races
            </Button>
          }
        >
          From race day on, open a race in My races and add a picture of your medal. It hangs here.
        </EmptyState>
      ) : (
        byYear(medals.data).map(([year, list]) => (
          <section key={year} aria-label={`Medals of ${year}`}>
            <Title order={2} mb="xs">
              {year}
            </Title>
            <SimpleGrid cols={{ base: 2, xs: 3, md: 4 }} spacing="md" component="ul" m={0} p={0}>
              {list.map((medal) => (
                <li key={medal.entryId} className={classes.medal}>
                  <Link href={{ pathname: "/my-races", query: { race: medal.entryId } }}>
                    {/* biome-ignore lint/performance/noImgElement: a private file from our own server */}
                    <img src={medal.url} alt="" loading="lazy" decoding="async" />
                    <strong>{medal.editionTitle}</strong>
                  </Link>
                  <Text size="sm">
                    {medal.rowName}
                    {medal.finishSeconds !== null && `, ${formatFinishTime(medal.finishSeconds)}`}
                  </Text>
                  <Text size="sm" c="dimmed">
                    {formatDay(medal.startDate)}
                  </Text>
                </li>
              ))}
            </SimpleGrid>
          </section>
        ))
      )}
    </Stack>
  );
}

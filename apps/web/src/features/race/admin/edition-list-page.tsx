import {
  Badge,
  Box,
  Button,
  Center,
  Group,
  Loader,
  Pagination,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { type EditionListItem, PUBLISH_STATUSES, type PublishStatus } from "@runify/validation";
import { IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { Fab } from "@/components/fab";
import { RaceBadges } from "@/components/race-badges";
import { RaceBanner } from "@/components/race-banner";
import { EmptyState, ErrorState } from "@/components/states";
import { api, unwrap } from "@/lib/api";
import { formatDates, formatPlace, PUBLISH_LABELS } from "@/lib/format";
import { adminEditionListKey } from "./keys";

const when = (race: EditionListItem) =>
  race.expectedMonth && !race.startDate
    ? `Around ${dayjs(`${race.expectedMonth}-01`).format("MMMM YYYY")}`
    : formatDates(race.startDate, race.endDate);

const PAGE_SIZE = 20;
const ALL = "all";
const statusOptions = [
  { value: ALL, label: "All" },
  ...PUBLISH_STATUSES.map((value) => ({ value, label: PUBLISH_LABELS[value] })),
];

export function EditionListPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<PublishStatus | null>(null);
  const [page, setPage] = useState(1);
  const [q] = useDebouncedValue(search.trim(), 300);

  const list = useQuery({
    queryKey: [...adminEditionListKey, q, status, page],
    queryFn: () =>
      unwrap(
        api.race.admin.editions.get({
          query: {
            page,
            pageSize: PAGE_SIZE,
            q: q || undefined,
            publishStatus: status ?? undefined,
          },
        }),
      ),
    placeholderData: (previous) => previous,
  });
  const data = list.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const filtered = Boolean(q || status);

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center">
        <Title order={1} size="h2">
          Manage races
        </Title>
        <Group gap="xs">
          <Button component={Link} href="/admin/races/import" variant="default">
            Import from a file
          </Button>
          <Button component={Link} href="/admin/races/new" visibleFrom="md">
            Add race
          </Button>
        </Group>
      </Group>
      <Fab floating href="/admin/races/new" label="Add race" icon={IconPlus} />
      <Group align="flex-end" gap="sm">
        <TextInput
          label="Search"
          placeholder="Title, city or organizer"
          value={search}
          onChange={(e) => {
            setSearch(e.currentTarget.value);
            setPage(1);
          }}
          style={{ flex: "1 1 220px" }}
        />
        <Select
          label="Status"
          data={statusOptions}
          value={status ?? ALL}
          allowDeselect={false}
          onChange={(value) => {
            setStatus(PUBLISH_STATUSES.find((s) => s === value) ?? null);
            setPage(1);
          }}
          w={{ base: "100%", xs: 180 }}
        />
      </Group>

      {list.error && !data ? (
        <ErrorState error={list.error} retry={() => list.refetch()} />
      ) : !data ? (
        <Center mih={200}>
          <Loader aria-label="Loading" />
        </Center>
      ) : data.items.length === 0 ? (
        filtered ? (
          <EmptyState title="No races match">Try a different search or status.</EmptyState>
        ) : (
          <EmptyState
            title="No races yet"
            action={
              <Button component={Link} href="/admin/races/new">
                Add the first race
              </Button>
            }
          >
            Races you add start as drafts. Publish one when it is ready for runners.
          </EmptyState>
        )
      ) : (
        <Stack gap={0} component="ul" p={0} m={0} style={{ listStyle: "none" }}>
          {data.items.map((edition) => (
            <Group
              key={edition.id}
              component="li"
              wrap="nowrap"
              align="flex-start"
              gap="md"
              py="sm"
              style={{ borderTop: "1px solid var(--mantine-color-default-border)" }}
            >
              <Box w={64} style={{ flexShrink: 0 }}>
                <RaceBanner
                  name={edition.title}
                  sport={edition.sport}
                  banner={edition.banner}
                  picture={edition.picture}
                  size="square"
                  decorative
                />
              </Box>
              <Stack gap={4} style={{ minWidth: 0, flex: 1 }}>
                <Text
                  component={Link}
                  href={`/admin/races/${edition.id}`}
                  fw={600}
                  c="var(--mantine-color-text)"
                  style={{ overflowWrap: "anywhere" }}
                >
                  {edition.title}
                </Text>
                <Text size="sm" c="dimmed">
                  {[when(edition), formatPlace(edition)].filter(Boolean).join(" · ")}
                </Text>
                <Group gap={6}>
                  <Badge
                    color={edition.publishStatus === "published" ? "course" : "gray"}
                    variant={edition.publishStatus === "published" ? "filled" : "light"}
                    tt="none"
                  >
                    {PUBLISH_LABELS[edition.publishStatus]}
                  </Badge>
                  <RaceBadges sport={edition.sport} eventStatus={edition.eventStatus} />
                  <Text size="sm" c="dimmed">
                    {edition.rowNames.length === 1
                      ? "1 distance"
                      : `${edition.rowNames.length} distances`}
                  </Text>
                </Group>
              </Stack>
            </Group>
          ))}
        </Stack>
      )}

      {data && pages > 1 && (
        <Group justify="center">
          <Pagination value={page} onChange={setPage} total={pages} size="sm" siblings={0} />
        </Group>
      )}
    </Stack>
  );
}

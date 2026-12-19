import { Anchor, Badge, Center, Group, Loader, Stack, Text, Title } from "@mantine/core";
import type { Suggestion, WorkflowStatus } from "@runify/validation";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import Link from "next/link";
import { ErrorState } from "@/components/states";
import { api, unwrap } from "@/lib/api";
import { SPORT_LABELS } from "@/lib/format";
import { suggestionsKey } from "./keys";

const STATUS_LABELS: Record<WorkflowStatus, string> = {
  submitted: "Waiting for review",
  in_review: "Being reviewed",
  accepted: "Accepted",
  rejected: "Not accepted",
};

function Item({ item }: { item: Suggestion }) {
  const details = [
    item.sport ? SPORT_LABELS[item.sport] : null,
    item.city,
    item.dateText,
    `Sent ${dayjs(item.createdAt).format("D MMM YYYY")}`,
  ].filter(Boolean);
  return (
    <Stack gap={4} py="sm">
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <Text fw={700} style={{ overflowWrap: "anywhere" }}>
          {item.eventName}
        </Text>
        <Badge
          variant={item.workflowStatus === "accepted" ? "filled" : "light"}
          color={item.workflowStatus === "accepted" ? "course" : "gray"}
          tt="none"
          style={{ flexShrink: 0 }}
        >
          {STATUS_LABELS[item.workflowStatus]}
        </Badge>
      </Group>
      <Text size="sm" c="dimmed">
        {details.join(" · ")}
      </Text>
      <Anchor
        href={item.link}
        target="_blank"
        rel="noopener noreferrer"
        size="sm"
        style={{ overflowWrap: "anywhere" }}
      >
        {item.link}
      </Anchor>
      {item.note && (
        <Text size="sm" style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
          <Text span c="dimmed">
            Your note:{" "}
          </Text>
          {item.note}
        </Text>
      )}
      {item.reviewNote && (
        <Text size="sm" style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
          <Text span c="dimmed">
            Reviewer's note:{" "}
          </Text>
          {item.reviewNote}
        </Text>
      )}
      {item.editionSlug ? (
        <Anchor component={Link} href={`/races/${item.editionSlug}`} size="sm" fw={600}>
          See the published race
        </Anchor>
      ) : (
        item.workflowStatus === "accepted" && (
          <Text size="sm" c="dimmed">
            The race is being prepared and is not published yet.
          </Text>
        )
      )}
    </Stack>
  );
}

export function SuggestHistory() {
  const list = useQuery({
    queryKey: suggestionsKey,
    queryFn: () => unwrap(api.race.suggestions.get()),
  });
  return (
    <Stack gap="xs" component="section" aria-labelledby="history" maw={560}>
      <Title order={2} size="h4" id="history">
        Your suggestions
      </Title>
      {list.error && !list.data ? (
        <ErrorState error={list.error} retry={() => list.refetch()} />
      ) : !list.data ? (
        <Center mih={80}>
          <Loader size="sm" aria-label="Loading your suggestions" />
        </Center>
      ) : list.data.length === 0 ? (
        <Text c="dimmed">
          No suggestions yet. Races you suggest show up here with what the reviewers decided.
        </Text>
      ) : (
        <Stack component="ul" gap={0} p={0} m={0} style={{ listStyle: "none" }}>
          {list.data.map((item) => (
            <li
              key={item.id}
              style={{ borderTop: "1px solid var(--mantine-color-default-border)" }}
            >
              <Item item={item} />
            </li>
          ))}
        </Stack>
      )}
    </Stack>
  );
}

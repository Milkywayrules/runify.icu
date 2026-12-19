import {
  Alert,
  Anchor,
  Badge,
  Button,
  Center,
  Group,
  Loader,
  Pagination,
  Paper,
  Select,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { type AdminSuggestion, WORKFLOW_STATUSES, type WorkflowStatus } from "@runify/validation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/states";
import { api, unwrap } from "@/lib/api";
import { SPORT_LABELS } from "@/lib/format";
import { ReviewModal } from "./review-modal";

dayjs.extend(relativeTime);
const PAGE_SIZE = 20;
const ALL = "all";
const STATUS_LABELS: Record<WorkflowStatus, string> = {
  submitted: "Submitted",
  in_review: "In review",
  accepted: "Accepted",
  rejected: "Rejected",
};
const statusOptions = [
  ...WORKFLOW_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] })),
  { value: ALL, label: "All" },
];
export const queueKey = ["admin", "suggestions"] as const;

const hostOf = (link: string) => {
  try {
    return new URL(link).hostname;
  } catch {
    return link;
  }
};

export function SuggestionQueuePage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<WorkflowStatus | null>("submitted");
  const [page, setPage] = useState(1);
  const [review, setReview] = useState<{
    suggestion: AdminSuggestion;
    action: "accept" | "reject";
  } | null>(null);
  const [accepted, setAccepted] = useState<AdminSuggestion | null>(null);

  const list = useQuery({
    queryKey: [...queueKey, status, page],
    queryFn: () =>
      unwrap(
        api.race.admin.suggestions.get({
          query: { page, pageSize: PAGE_SIZE, status: status ?? undefined },
        }),
      ),
    placeholderData: (previous) => previous,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: queueKey });
  const start = useMutation({
    mutationFn: (id: string) => unwrap(api.race.admin.suggestions({ id })["start-review"].post()),
    onSettled: refresh,
  });

  const data = list.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <Stack gap="md" maw={820}>
      <Title order={1} size="h2">
        Review suggestions
      </Title>
      <Text c="dimmed" size="sm">
        Check the link, then accept the suggestion as a new draft race or as an existing one, or
        reject it with a note. The runner sees your note.
      </Text>
      <Select
        label="Show"
        data={statusOptions}
        value={status ?? ALL}
        allowDeselect={false}
        w={{ base: "100%", xs: 200 }}
        onChange={(value) => {
          setStatus(WORKFLOW_STATUSES.find((s) => s === value) ?? null);
          setPage(1);
        }}
      />
      {accepted && (
        <Alert color="course" withCloseButton onClose={() => setAccepted(null)} role="status">
          <Group gap="xs">
            <Text size="sm">{accepted.eventName} was accepted.</Text>
            {accepted.editionId && (
              <Anchor component={Link} href={`/admin/races/${accepted.editionId}`} size="sm">
                Edit the race
              </Anchor>
            )}
          </Group>
        </Alert>
      )}
      {start.error && (
        <Alert color="red" role="alert">
          {start.error.message}
        </Alert>
      )}

      {list.error && !data ? (
        <ErrorState error={list.error} retry={() => list.refetch()} />
      ) : !data ? (
        <Center mih={200}>
          <Loader aria-label="Loading" />
        </Center>
      ) : data.items.length === 0 ? (
        <EmptyState title={status === "submitted" ? "Nothing waiting" : "Nothing here"}>
          {status === "submitted"
            ? "New suggestions from runners show up here."
            : "No suggestions have this status."}
        </EmptyState>
      ) : (
        <Stack gap="sm" component="ul" p={0} m={0} style={{ listStyle: "none" }}>
          {data.items.map((suggestion) => (
            <li key={suggestion.id}>
              <Paper withBorder p="sm">
                <Stack gap="xs">
                  <Group justify="space-between" align="flex-start" wrap="nowrap">
                    <Text fw={600} style={{ overflowWrap: "anywhere" }}>
                      {suggestion.eventName}
                    </Text>
                    <Badge
                      variant={suggestion.workflowStatus === "submitted" ? "filled" : "light"}
                      color={suggestion.workflowStatus === "rejected" ? "gray" : "course"}
                      tt="none"
                      style={{ flexShrink: 0 }}
                    >
                      {STATUS_LABELS[suggestion.workflowStatus]}
                    </Badge>
                  </Group>
                  <Text size="sm" c="dimmed">
                    {[
                      suggestion.sport ? SPORT_LABELS[suggestion.sport] : null,
                      suggestion.city,
                      suggestion.dateText,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "No sport, place or date given"}
                  </Text>
                  <Anchor
                    href={suggestion.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    size="sm"
                    style={{ overflowWrap: "anywhere" }}
                  >
                    {hostOf(suggestion.link)} (opens in a new tab)
                  </Anchor>
                  {suggestion.note && (
                    <Text size="sm" style={{ overflowWrap: "anywhere" }}>
                      Runner's note: {suggestion.note}
                    </Text>
                  )}
                  <Text size="xs" c="dimmed">
                    From {suggestion.suggestedBy.name} ({suggestion.suggestedBy.email}),{" "}
                    <span title={dayjs(suggestion.createdAt).format("YYYY-MM-DD HH:mm")}>
                      {dayjs(suggestion.createdAt).fromNow()}
                    </span>
                  </Text>
                  {suggestion.reviewNote && (
                    <Text size="sm" style={{ overflowWrap: "anywhere" }}>
                      Review note: {suggestion.reviewNote}
                    </Text>
                  )}
                  {(suggestion.workflowStatus === "submitted" ||
                    suggestion.workflowStatus === "in_review") && (
                    <Group gap="xs">
                      {suggestion.workflowStatus === "submitted" && (
                        <Button
                          size="xs"
                          variant="default"
                          loading={start.isPending && start.variables === suggestion.id}
                          onClick={() => start.mutate(suggestion.id)}
                        >
                          Start review
                        </Button>
                      )}
                      <Button size="xs" onClick={() => setReview({ suggestion, action: "accept" })}>
                        Accept
                      </Button>
                      <Button
                        size="xs"
                        variant="default"
                        color="red"
                        onClick={() => setReview({ suggestion, action: "reject" })}
                      >
                        Reject
                      </Button>
                    </Group>
                  )}
                  {suggestion.workflowStatus === "accepted" && suggestion.editionId && (
                    <Anchor
                      component={Link}
                      href={`/admin/races/${suggestion.editionId}`}
                      size="sm"
                    >
                      Edit the race
                    </Anchor>
                  )}
                </Stack>
              </Paper>
            </li>
          ))}
        </Stack>
      )}

      {data && pages > 1 && (
        <Group justify="center">
          <Pagination value={page} onChange={setPage} total={pages} size="sm" siblings={0} />
        </Group>
      )}

      {review && (
        <ReviewModal
          key={`${review.suggestion.id}-${review.action}`}
          suggestion={review.suggestion}
          action={review.action}
          onClose={() => setReview(null)}
          onDone={(done) => {
            setReview(null);
            if (review.action === "accept") setAccepted(done);
            refresh();
          }}
        />
      )}
    </Stack>
  );
}

import { Anchor, Center, Loader, Paper, Select, Stack, Text } from "@mantine/core";
import { type RaceReport, REPORT_STATUSES, type ReportStatus } from "@runify/validation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState } from "@/components/states";
import { api, unwrap } from "@/lib/api";
import { checksKey } from "./check-list";
import { CloseReportSheet } from "./close-report-sheet";
import { Paging } from "./paging";

const PAGE_SIZE = 20;
const LABELS: Record<ReportStatus, string> = {
  open: "Open",
  fixed: "Fixed",
  not_a_mistake: "Not a mistake",
};
const reportsKey = ["admin", "reports"] as const;

export function ReportQueue() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ReportStatus>("open");
  const [page, setPage] = useState(1);
  const [closing, setClosing] = useState<RaceReport | null>(null);
  const list = useQuery({
    queryKey: [...reportsKey, status, page],
    queryFn: () =>
      unwrap(api.race.admin.reports.get({ query: { page, pageSize: PAGE_SIZE, status } })),
    placeholderData: (previous) => previous,
  });
  const data = list.data;

  return (
    <Stack gap="sm">
      <Select
        label="Show"
        data={REPORT_STATUSES.map((value) => ({ value, label: LABELS[value] }))}
        value={status}
        allowDeselect={false}
        w={{ base: "100%", xs: 200 }}
        onChange={(value) => {
          setStatus(REPORT_STATUSES.find((s) => s === value) ?? "open");
          setPage(1);
        }}
      />
      {list.error && !data ? (
        <ErrorState error={list.error} retry={() => list.refetch()} />
      ) : !data ? (
        <Center mih={200}>
          <Loader aria-label="Loading" />
        </Center>
      ) : data.items.length === 0 ? (
        <EmptyState title={status === "open" ? "No open reports" : "Nothing here"}>
          {status === "open"
            ? "Mistakes that runners report show up here."
            : "No reports have this outcome."}
        </EmptyState>
      ) : (
        <Stack gap="sm" component="ul" p={0} m={0} style={{ listStyle: "none" }}>
          {data.items.map((report) => (
            <li key={report.id}>
              <Paper withBorder p="sm">
                <Stack gap="xs" align="flex-start">
                  <Anchor
                    component={Link}
                    href={`/admin/races/${report.editionId}`}
                    fw={600}
                    style={{ overflowWrap: "anywhere" }}
                  >
                    {report.editionTitle}
                  </Anchor>
                  <Text size="sm" style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
                    {report.text}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {dayjs(report.createdAt).format("D MMM YYYY")}
                    {report.status !== "open" && ` · ${LABELS[report.status]}`}
                  </Text>
                  {report.note && (
                    <Text size="sm" style={{ overflowWrap: "anywhere" }}>
                      Note to the runner: {report.note}
                    </Text>
                  )}
                  {report.status === "open" && (
                    <Anchor
                      component="button"
                      type="button"
                      size="sm"
                      onClick={() => setClosing(report)}
                    >
                      Close
                    </Anchor>
                  )}
                </Stack>
              </Paper>
            </li>
          ))}
        </Stack>
      )}
      {data && (
        <Paging page={page} onChange={setPage} total={data.total} pageSize={data.pageSize} />
      )}
      {closing && (
        <CloseReportSheet
          key={closing.id}
          report={closing}
          onClose={() => setClosing(null)}
          onDone={() => {
            setClosing(null);
            queryClient.invalidateQueries({ queryKey: reportsKey });
            queryClient.invalidateQueries({ queryKey: checksKey });
          }}
        />
      )}
    </Stack>
  );
}

import { Stack, Tabs, Text, Title } from "@mantine/core";
import { useRouter } from "next/router";
import { CheckList } from "./check-list";
import { ReportQueue } from "./report-queue";

const TABS = ["details", "reports"] as const;

export function ChecksPage() {
  const router = useRouter();
  const tab = router.query.tab === "reports" ? "reports" : "details";
  return (
    <Stack gap="md" maw={820}>
      <Title order={1} size="h2">
        To check
      </Title>
      <Text c="dimmed" size="sm">
        Listed races whose details have gone longest without a check, and mistakes runners have
        reported.
      </Text>
      <Tabs
        value={tab}
        onChange={(value) =>
          router.replace({ pathname: router.pathname, query: { tab: value } }, undefined, {
            shallow: true,
          })
        }
      >
        <Tabs.List>
          <Tabs.Tab value={TABS[0]}>Details to check</Tabs.Tab>
          <Tabs.Tab value={TABS[1]}>Mistake reports</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value={TABS[0]} pt="md">
          <CheckList />
        </Tabs.Panel>
        <Tabs.Panel value={TABS[1]} pt="md">
          <ReportQueue />
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}

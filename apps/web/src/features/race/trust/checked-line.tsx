import { Anchor, Button, Group, Text } from "@mantine/core";
import dayjs from "dayjs";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { useMe } from "@/features/account";
import { ReportSheet } from "./report-sheet";

interface Props {
  checkedAt: string | null;
  editionId: string;
  title: string;
}

/** One quiet line on when an admin last checked the details, and the way to report a mistake. */
export function CheckedLine({ checkedAt, editionId, title }: Props) {
  const router = useRouter();
  const { me } = useMe();
  const [open, setOpen] = useState(false);
  return (
    <Group gap="xs" align="baseline">
      {checkedAt && (
        <Text size="sm" c="dimmed">
          Details checked {dayjs(checkedAt).format("D MMM YYYY")}
        </Text>
      )}
      {me === null ? (
        <Anchor
          component={Link}
          href={{ pathname: "/sign-in", query: { next: router.asPath } }}
          size="sm"
        >
          Report a mistake
        </Anchor>
      ) : (
        <Button variant="subtle" size="compact-sm" onClick={() => setOpen(true)} disabled={!me}>
          Report a mistake
        </Button>
      )}
      {open && <ReportSheet editionId={editionId} title={title} onClose={() => setOpen(false)} />}
    </Group>
  );
}

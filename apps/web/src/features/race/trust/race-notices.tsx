import { Anchor, Collapse, Stack, Text } from "@mantine/core";
import type { RaceNotice } from "@runify/validation";
import dayjs from "dayjs";
import { useState } from "react";

function Notice({ notice }: { notice: RaceNotice }) {
  return (
    <div>
      <Text size="xs" c="dimmed">
        {dayjs(notice.postedAt).format("D MMM YYYY")}
      </Text>
      <Text size="sm" style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
        {notice.text}
      </Text>
    </div>
  );
}

/** News from the organisers, newest first. Older items fold away. */
export function RaceNotices({ notices }: { notices: RaceNotice[] }) {
  const [open, setOpen] = useState(false);
  const sorted = [...notices].sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  const [newest, ...older] = sorted;
  if (!newest) return null;
  const fold = older.length > 1;
  return (
    <Stack gap="sm" component="section" aria-label="News about this race">
      <Notice notice={newest} />
      {fold ? (
        <>
          <Collapse expanded={open} id="older-news">
            <Stack gap="sm">
              {older.map((notice) => (
                <Notice key={notice.id} notice={notice} />
              ))}
            </Stack>
          </Collapse>
          <Anchor
            component="button"
            type="button"
            size="sm"
            w="fit-content"
            aria-expanded={open}
            aria-controls="older-news"
            onClick={() => setOpen(!open)}
          >
            {open ? "Hide older news" : "Older news"}
          </Anchor>
        </>
      ) : (
        older.map((notice) => <Notice key={notice.id} notice={notice} />)
      )}
    </Stack>
  );
}

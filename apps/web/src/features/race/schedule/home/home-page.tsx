import { Center, Loader, Stack, Text, Title } from "@mantine/core";
import type { ScheduleEntry } from "@runify/validation";
import dayjs from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { AskCard } from "@/components/ask-card";
import { FactTile, FactTiles } from "@/components/fact-tile";
import { MEANING } from "@/components/meanings";
import { ErrorState } from "@/components/states";
import { useMe } from "@/features/account";
import { StartHere } from "@/features/guide";
import { topicIcon, useLatestMessages } from "@/features/inbox";
import { formatFinishTime, formatMoney } from "@/lib/format";
import { jakartaToday } from "@/lib/today";
import { useCalendarFeed } from "../calendar-feed";
import { EntrySheet } from "../my-races/entry-sheet";
import { useSeason } from "../my-races/use-season";
import { dayIn } from "../my-races/words";
import {
  deadlinesOf,
  defaultYear,
  feesOf,
  lastDayOf,
  splitYear,
  stageOf,
  yearOf,
} from "../my-races/year";
import { mostUrgent, nextRaces, raceName } from "./ask";
import { startGoals } from "./goals";
import classes from "./home.module.css";
import { ComingUp, Landing } from "./landing";
import { NextRaceCard } from "./next-race-card";
import type { HomeProps } from "./server";

export function HomePage({ races, signedIn }: HomeProps) {
  const { me, has } = useMe();
  // The server already knew who is there, so nobody sees the wrong page first.
  if (me === null || (me === undefined && !signedIn)) return <Landing races={races} />;
  if (!me) return <Loading />;
  return (
    <Stack gap="md">
      <Title order={1} className={classes.greeting}>
        Hi {me.name.trim().split(/\s+/)[0]}
      </Title>
      {has("runner") ? <Runner races={races} /> : <ComingUp races={races} />}
    </Stack>
  );
}

const Loading = () => (
  <Center mih={240}>
    <Loader aria-label="Loading" />
  </Center>
);

function Runner({ races }: Pick<HomeProps, "races">) {
  const { active, archived, clashes } = useSeason();
  const feed = useCalendarFeed();
  const [openId, setOpenId] = useState<string | null>(null);
  const today = jakartaToday();
  const entries = active.data;
  if (!entries)
    return active.error ? (
      <ErrorState error={active.error} retry={() => active.refetch()} />
    ) : (
      <Loading />
    );

  const next = nextRaces(entries, today);
  const ask = mostUrgent(entries, clashes, today);
  const openEntry = () => ask && setOpenId(ask.entry.id);
  return (
    <>
      {next.length > 0 ? (
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a strip that scrolls must be reachable by keyboard
        <ul className={classes.strip} aria-label="Next races" tabIndex={0}>
          {next.map((entry) => (
            <NextRaceCard key={entry.id} entry={entry} today={today} />
          ))}
        </ul>
      ) : (
        <div>
          <Title order={2}>
            {entries.length > 0 ? "What will you run next?" : "Which race will be your first?"}
          </Title>
          <Text mt={4}>
            Save a race and this page counts down to it, with what you still have to do.
          </Text>
        </div>
      )}
      <div className={classes.below}>
        {archived.data && feed.data && (
          <StartHere goals={startGoals([...entries, ...archived.data], feed.data.path !== null)} />
        )}
        {ask?.kind === "closing" && (
          <AskCard
            title={`Registration closes ${dayIn(ask.days)}`}
            actions={[
              { label: "I am registered", onClick: openEntry },
              ...(ask.entry.listed
                ? [{ label: "Open the race", href: `/races/${ask.entry.edition.slug}` }]
                : []),
            ]}
          >
            {raceName(ask.entry, entries)} is still planned.
          </AskCard>
        )}
        {ask?.kind === "finish" && (
          <AskCard
            title={`How was ${raceName(ask.entry, entries)}?`}
            actions={[{ label: "Add finish time", onClick: openEntry }]}
          >
            Add your time and get your stamp.
          </AskCard>
        )}
        {ask?.kind === "papers" && (
          <AskCard
            title={`Keep your papers of ${raceName(ask.entry, entries)}?`}
            actions={[{ label: "Choose", onClick: openEntry }]}
          >
            The race is over. Without an answer they are deleted.
          </AskCard>
        )}
        {ask?.kind === "clash" && (
          <AskCard
            title={ask.title}
            actions={[
              { label: "Look at my races", href: `/my-races?year=${yearOf(ask.entry) ?? ""}` },
            ]}
          >
            {ask.text}
          </AskCard>
        )}
        {entries.length > 0 && <Facts entries={entries} today={today} />}
        <Latest />
      </div>
      {next.length === 0 && races.length > 0 && <ComingUp races={races} />}
      <EntrySheet
        entry={entries.find((entry) => entry.id === openId) ?? null}
        onClose={() => setOpenId(null)}
      />
    </>
  );
}

function Facts({ entries, today }: { entries: ScheduleEntry[]; today: string }) {
  // The year that My races opens on, so in December this is the next one.
  const year = defaultYear(entries, today);
  const { all, coming, done } = splitYear(entries, year, today);
  const [closing] = deadlinesOf(entries, today);
  const [last] = entries
    .filter((entry) => entry.finishSeconds && stageOf(entry, today) === "done")
    .sort((a, b) => (lastDayOf(b) ?? "").localeCompare(lastDayOf(a) ?? ""));
  const finished = done.filter((entry) => entry.runnerStatus !== "dnf");
  const fees = feesOf(all);
  return (
    <div className={classes.facts}>
      <FactTiles>
        <FactTile
          icon={MEANING.season}
          label={today.startsWith(String(year)) ? "This year" : `In ${year}`}
          value={`${finished.length} done`}
          detail={`${coming.length} to go`}
          href={`/my-races?year=${year}`}
        />
        <FactTile
          icon={MEANING.finishTime}
          label="Last finish"
          value={last?.finishSeconds ? formatFinishTime(last.finishSeconds) : "None yet"}
          detail={last?.edition.title}
          href={last && `/my-races?race=${last.id}`}
        />
        <FactTile
          icon={MEANING.registration}
          label="Closing soon"
          value={
            closing
              ? `${closing.phase ?? "Registration"} for ${closing.entry.edition.title} ends ${dayjs(closing.closesOn).format("D MMM")}`
              : "Nothing"
          }
          href={closing && `/my-races?race=${closing.entry.id}`}
        />
        <FactTile
          icon={MEANING.fee}
          label={`Entry fees ${year}`}
          value={fees.map((fee) => formatMoney(fee.total, fee.currency)).join(" and ") || "None"}
          detail={fees.length > 0 && "Lowest listed prices"}
        />
      </FactTiles>
    </div>
  );
}

function Latest() {
  const messages = useLatestMessages(2);
  if (messages.length === 0) return null;
  return (
    <section aria-label="Latest from your inbox">
      <ul className={classes.messages}>
        {messages.map((message) => {
          const Icon = topicIcon(message.topic);
          return (
            <li key={message.id}>
              <Link
                href="/inbox"
                className={classes.message}
                data-unread={message.readAt === null || undefined}
              >
                <Icon size={20} aria-hidden />
                <span className={classes.messageTitle}>{message.title}</span>
                {message.readAt === null && (
                  <Text span c="course" fw={700} flex="none">
                    New
                  </Text>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

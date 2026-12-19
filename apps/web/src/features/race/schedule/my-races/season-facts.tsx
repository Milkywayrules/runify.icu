import { Anchor, Card, Stack, Text, Title } from "@mantine/core";
import type { ScheduleEntry } from "@runify/validation";
import dayjs from "dayjs";
import Link from "next/link";
import { useState } from "react";
import { formatMoney } from "@/lib/format";
import { CalendarFeedSheet } from "../calendar-feed";
import classes from "./my-races.module.css";
import { countdownOf } from "./words";
import { type Deadline, isOnCalendar } from "./year";

interface Props {
  year: number;
  today: string;
  coming: ScheduleEntry[];
  deadlines: Deadline[];
  fees: { currency: string; total: number }[];
  archived: number;
}

export function SeasonFacts({ year, today, coming, deadlines, fees, archived }: Props) {
  const [feed, setFeed] = useState(false);
  const next = coming.find((entry) => isOnCalendar(entry, today));
  return (
    <Stack component="section" gap="xs" aria-labelledby="facts">
      <Title order={2} id="facts">
        {year} in short
      </Title>
      {(next || deadlines.length > 0 || fees.length > 0) && (
        <Card>
          <dl className={classes.facts}>
            {next && (
              <div className={classes.fact}>
                <dt>
                  Next race
                  <Text span display="block" size="sm" c="dimmed">
                    {next.edition.title}
                  </Text>
                </dt>
                <dd>{countdownOf(next, today)}</dd>
              </div>
            )}
            {deadlines.map(({ entry, phase, closesOn }) => (
              <div key={`${entry.id} ${phase}`} className={classes.fact}>
                <dt>
                  {phase ? `${phase} ends` : "Registration closes"}
                  <Text span display="block" size="sm" c="dimmed">
                    {entry.edition.title}
                  </Text>
                </dt>
                <dd>{dayjs(closesOn).format("D MMM YYYY")}</dd>
              </div>
            ))}
            {fees.length > 0 && (
              <div className={classes.fact}>
                <dt>
                  Entry fees
                  <Text span display="block" size="sm" c="dimmed">
                    The lowest listed price of each race, without skipped ones
                  </Text>
                </dt>
                <dd>{fees.map((fee) => formatMoney(fee.total, fee.currency)).join(" and ")}</dd>
              </div>
            )}
          </dl>
        </Card>
      )}
      <div className={classes.more}>
        <Anchor component="button" type="button" onClick={() => setFeed(true)}>
          Calendar link
        </Anchor>
        <Anchor component={Link} href="/medals">
          Medals
        </Anchor>
        <Anchor component={Link} href="/my-races?archived=1">
          {archived > 0 ? `Archived races (${archived})` : "Archived races"}
        </Anchor>
      </div>
      <CalendarFeedSheet opened={feed} onClose={() => setFeed(false)} />
    </Stack>
  );
}

import { Alert, List, Stack, Text, Title } from "@mantine/core";
import { type ScheduleEntry, type SeasonSummary, TIGHT_GAP_DAYS } from "@runify/validation";
import dayjs from "dayjs";
import { formatMoney } from "@/lib/format";
import classes from "./season.module.css";

interface Props {
  summary: SeasonSummary;
  entries: ScheduleEntry[];
}

export function SeasonOverview({ summary, entries }: Props) {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const name = (id: string) => {
    const entry = byId.get(id);
    return entry ? `${entry.edition.title} (${entry.row.name})` : "a race";
  };
  const { next, clashes, deadlines } = summary;
  const nextEntry = next ? byId.get(next.entryId) : undefined;

  return (
    <Stack gap="md">
      {next && (
        <section className={classes.next} aria-label="Next race">
          <div className={classes.days}>
            {next.daysUntil}
            <span className={classes.daysUnit}>{next.daysUntil === 1 ? "day" : "days"}</span>
          </div>
          <div>
            <Title order={2} className={classes.nextTitle}>
              {nextEntry ? nextEntry.edition.title : next.title}
            </Title>
            <p className={classes.nextMeta}>
              {[nextEntry?.row.name, dayjs(next.date).format("ddd D MMM YYYY")]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </section>
      )}

      {(clashes.length > 0 || deadlines.length > 0) && (
        <Alert color="flare" variant="light" title="Things to check">
          <List size="sm" spacing={4}>
            {clashes.map((clash) => (
              <List.Item key={clash.entryIds.join("-")}>
                {clash.kind === "overlap"
                  ? `Overlap: ${name(clash.entryIds[0])} and ${name(clash.entryIds[1])} fall on the same days.`
                  : `Tight gap: ${clash.gapDays === 1 ? "1 day" : `${clash.gapDays} days`} between ${name(clash.entryIds[0])} and ${name(clash.entryIds[1])}. Races under ${TIGHT_GAP_DAYS} days apart are flagged.`}
              </List.Item>
            ))}
            {deadlines.map((deadline) => (
              <List.Item key={deadline.entryId}>
                {`Registration for ${name(deadline.entryId)} closes ${deadline.daysUntil === 0 ? "today" : deadline.daysUntil === 1 ? "tomorrow" : `in ${deadline.daysUntil} days`}, ${dayjs(deadline.closesOn).format("D MMM")}, and it is still marked planned.`}
              </List.Item>
            ))}
          </List>
        </Alert>
      )}
    </Stack>
  );
}

export function SeasonFees({ fees }: Pick<SeasonSummary, "fees">) {
  if (fees.length === 0) return null;
  return (
    <Stack gap={2} component="section" aria-labelledby="fees">
      <Title order={2} size="h3" id="fees">
        Estimated entry fees
      </Title>
      <Text>{fees.map((fee) => formatMoney(fee.total, fee.currency)).join(" and ")}</Text>
      <Text size="sm" c="dimmed">
        An estimate from the lowest listed fee for races you plan, have entered or have run. Actual
        fees may differ.
      </Text>
    </Stack>
  );
}

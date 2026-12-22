import { Button, Group, Radio, Stack, Text } from "@mantine/core";
import { type CategoryRow, type EditionDetail, ownRaceDay } from "@runify/validation";
import dayjs from "dayjs";
import Link from "next/link";
import { useRouter } from "next/router";
import { useId, useState } from "react";
import { Sheet } from "@/components/sheet";
import { useMe } from "@/features/account";
import { moneyRange } from "@/lib/money";
import classes from "./my-stuff.module.css";
import { say } from "./notify";
import { useMyEntries, useSaveEntry } from "./use-entries";

interface Props {
  edition: Pick<EditionDetail, "id" | "eventStatus" | "rows" | "startDate" | "endDate">;
}

const facts = (row: CategoryRow, edition: Props["edition"]) => {
  const day = ownRaceDay(edition, row);
  const start = [day && dayjs(day).format("ddd D MMM"), row.startTime].filter(Boolean).join(", ");
  return (
    [moneyRange([row.feeMin, row.feeMax], row.currency), start && `Starts ${start}`]
      .filter(Boolean)
      .join(" · ") || "Price and start time not announced yet"
  );
};

/** Saves a race to My races. Asks for the distance only when there is a choice. */
export function SaveRace({ edition }: Props) {
  const router = useRouter();
  const formId = useId();
  const { me, has } = useMe();
  const { entries, loading, error } = useMyEntries(edition.id);
  const [choosing, setChoosing] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const save = useSaveEntry((entry) => {
    setChoosing(false);
    say(`${entry.row.name} is in My races now.`);
  });

  const saved = entries.filter((entry) => entry.hubVisibility === "active");
  const open = edition.rows.filter((row) => !saved.some((entry) => entry.row.id === row.id));
  const archived = (row: CategoryRow) => entries.some((entry) => entry.row.id === row.id);
  const [only] = open;

  if (edition.eventStatus === "cancelled" && saved.length === 0)
    return <Text c="dimmed">This race was cancelled, so it cannot be saved.</Text>;
  if (edition.rows.length === 0 && saved.length === 0)
    return <Text c="dimmed">You can save this race when its distances are listed.</Text>;
  if (me === null)
    return (
      <Button component={Link} href={{ pathname: "/sign-in", query: { next: router.asPath } }}>
        Add to my races
      </Button>
    );
  if (me && !has("runner")) return null;

  const choose = () => {
    // One distance from the start leaves nothing to choose. The last one of several is named first.
    if (edition.rows.length === 1 && only) return save.mutate(only.id);
    setChosen(open.length === 1 && only ? only.id : null);
    setChoosing(true);
  };
  const canAdd = open.length > 0 && edition.eventStatus !== "cancelled";
  return (
    <>
      <Group gap="xs">
        {saved.length > 0 && (
          <Text fw={600}>In My races: {saved.map((entry) => entry.row.name).join(", ")}</Text>
        )}
        {(saved.length === 0 || canAdd) && (
          <Button
            variant={saved.length > 0 ? "subtle" : "filled"}
            onClick={choose}
            loading={save.isPending && !choosing}
            disabled={loading || error !== null}
          >
            {saved.length > 0 ? "Add another distance" : "Add to my races"}
          </Button>
        )}
      </Group>
      <Sheet
        opened={choosing}
        onClose={() => setChoosing(false)}
        title="Which distance?"
        footer={
          <Button type="submit" form={formId} fullWidth disabled={!chosen} loading={save.isPending}>
            Save
          </Button>
        }
      >
        <form
          id={formId}
          onSubmit={(event) => {
            event.preventDefault();
            if (chosen) save.mutate(chosen);
          }}
        >
          <Radio.Group value={chosen} onChange={setChosen} aria-label="Distance">
            <Stack gap="xs">
              {open.map((row) => (
                <Radio.Card key={row.id} value={row.id} className={classes.choice}>
                  <Radio.Indicator />
                  <span>
                    <Text span display="block" fw={600}>
                      {row.name}
                    </Text>
                    <Text span display="block" size="sm" c="dimmed">
                      {facts(row, edition)}
                    </Text>
                    {archived(row) && (
                      <Text span display="block" size="sm" c="dimmed">
                        In your archive. Saving brings it back with your notes.
                      </Text>
                    )}
                  </span>
                </Radio.Card>
              ))}
            </Stack>
          </Radio.Group>
        </form>
      </Sheet>
    </>
  );
}

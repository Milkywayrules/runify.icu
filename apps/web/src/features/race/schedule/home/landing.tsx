import { Anchor, Button, Group, Stack, Text, Title } from "@mantine/core";
import type { EditionListItem } from "@runify/validation";
import Link from "next/link";
import classes from "./home.module.css";
import { RaceCards } from "./race-cards";

export function Landing({ races }: { races: EditionListItem[] }) {
  return (
    <Stack gap={36}>
      <Stack gap="md" maw={560} pt={{ base: "xs", md: "lg" }}>
        <Title order={1} className={classes.promise}>
          All your races in one place
        </Title>
        <Text size="lg">
          Find a race, save it, and runify tells you when its date changes or registration is about
          to close.
        </Text>
        <Group gap="xs">
          <Button component={Link} href="/sign-up" size="md">
            Create account
          </Button>
          <Button component={Link} href="/sign-in" size="md" variant="default">
            Sign in
          </Button>
          <Anchor component={Link} href="/guide" className={classes.all} px="xs">
            How it works
          </Anchor>
        </Group>
      </Stack>
      {races.length > 0 && <ComingUp races={races} />}
    </Stack>
  );
}

export function ComingUp({ races }: { races: EditionListItem[] }) {
  return (
    <section aria-labelledby="coming-up">
      <div className={classes.heading}>
        <Title order={2} id="coming-up">
          Coming up
        </Title>
        <Anchor component={Link} href="/races" className={classes.all}>
          See all races
        </Anchor>
      </div>
      <RaceCards races={races} />
    </section>
  );
}

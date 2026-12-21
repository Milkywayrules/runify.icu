import { Button, Group, Title, VisuallyHidden } from "@mantine/core";
import { IconChevronRight, IconCircle, IconCircleCheckFilled } from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";
import classes from "./guide.module.css";
import { Tour } from "./tour";
import { useStartList } from "./use-start-list";

export interface Goal {
  text: string;
  done: boolean;
  href: string;
}

/** The first things to do, ticked off by what the runner really did. Gone when all are done. */
export function StartHere({ goals }: { goals: Goal[] }) {
  const { hidden, hide } = useStartList();
  const [touring, setTouring] = useState(false);
  const done = goals.filter((goal) => goal.done).length;
  if (hidden || done === goals.length) return null;
  return (
    <section className={classes.card} aria-labelledby="start-here">
      <div className={classes.startHead}>
        <Title order={2} id="start-here">
          Start here
        </Title>
        <span className={classes.count}>
          {done} of {goals.length} done
        </span>
      </div>
      <ul className={classes.goals}>
        {goals.map((goal) =>
          goal.done ? (
            <li key={goal.text} className={classes.goal} data-done>
              <IconCircleCheckFilled size={22} aria-hidden />
              <span>
                {goal.text}
                <VisuallyHidden>, done</VisuallyHidden>
              </span>
            </li>
          ) : (
            <li key={goal.text}>
              <Link href={goal.href} className={classes.goal}>
                <IconCircle size={22} aria-hidden />
                <span>{goal.text}</span>
                <IconChevronRight size={20} aria-hidden />
              </Link>
            </li>
          ),
        )}
      </ul>
      <Group gap="xs" mt="xs">
        <Button variant="light" onClick={() => setTouring(true)}>
          Show me around
        </Button>
        <Button variant="subtle" onClick={hide}>
          Skip this
        </Button>
      </Group>
      <Tour opened={touring} onClose={() => setTouring(false)} />
    </section>
  );
}

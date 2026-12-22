import { Anchor, Button, Group, Text, Title } from "@mantine/core";
import { useMounted } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import Link from "next/link";
import { useState } from "react";
import { useMe } from "@/features/account";
import classes from "./guide.module.css";
import { TOPICS } from "./topics";
import { Tour } from "./tour";
import { useStartList } from "./use-start-list";

export function GuidePage() {
  const { has } = useMe();
  const [touring, setTouring] = useState(false);
  const { hidden, show } = useStartList();
  const mounted = useMounted();
  return (
    <div className={classes.page}>
      <div>
        <Title order={1}>How runify works</Title>
        <Text mt={4}>Read about one part, or take the short tour. It takes about a minute.</Text>
        <Group gap="xs" mt="sm">
          <Button onClick={() => setTouring(true)}>Show me around</Button>
          {mounted && hidden && has("runner") && (
            <Button
              variant="default"
              onClick={() => {
                show();
                notifications.show({ message: "The start list is back on Home." });
              }}
            >
              Bring back the start list
            </Button>
          )}
        </Group>
      </div>
      {TOPICS.filter((topic) => !topic.role || has(topic.role)).map((topic) => (
        <section
          key={topic.id}
          id={topic.id}
          aria-labelledby={`${topic.id}-title`}
          className={`${classes.card} ${classes.topic}`}
        >
          <span className={classes.icon}>
            <topic.icon size={24} aria-hidden />
          </span>
          <Title order={2} id={`${topic.id}-title`}>
            {topic.title}
          </Title>
          <Text>{topic.text}</Text>
          <ol className={classes.steps}>
            {topic.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <Anchor component={Link} href={topic.link.href} className={classes.link}>
            {topic.link.label}
          </Anchor>
        </section>
      ))}
      <Tour opened={touring} onClose={() => setTouring(false)} />
    </div>
  );
}

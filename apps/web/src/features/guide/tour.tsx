import { Button, Text, Title, VisuallyHidden } from "@mantine/core";
import { useEffect, useRef, useState } from "react";
import { Sheet } from "@/components/sheet";
import classes from "./guide.module.css";
import { TOUR } from "./topics";

/** A short walk through the app, one feature at a time. It only opens when someone asks for it. */
export function Tour({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const [at, setAt] = useState(0);
  const slide = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (opened) setAt(0);
    moved.current = false;
  }, [opened]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new step is read out from its start
  useEffect(() => {
    if (moved.current) slide.current?.focus({ preventScroll: true });
  }, [at]);
  const go = (to: number) => {
    moved.current = true;
    setAt(to);
  };

  const topic = TOUR[at];
  if (!topic) return null;
  const last = at === TOUR.length - 1;
  return (
    <Sheet
      opened={opened}
      onClose={onClose}
      title="How runify works"
      footer={
        <div className={classes.nav}>
          {at === 0 ? (
            <Button variant="subtle" onClick={onClose}>
              Skip
            </Button>
          ) : (
            <Button variant="subtle" onClick={() => go(at - 1)}>
              Back
            </Button>
          )}
          <span className={classes.dots} aria-hidden>
            {TOUR.map(({ id }, index) => (
              <span key={id} data-on={index === at || undefined} />
            ))}
          </span>
          <Button onClick={() => (last ? onClose() : go(at + 1))}>{last ? "Done" : "Next"}</Button>
        </div>
      }
    >
      <div ref={slide} tabIndex={-1} className={classes.slide}>
        <span className={classes.icon}>
          <topic.icon size={36} aria-hidden />
        </span>
        <Title order={3}>
          {topic.title}
          <VisuallyHidden>
            , {at + 1} of {TOUR.length}
          </VisuallyHidden>
        </Title>
        <Text>{topic.text}</Text>
      </div>
    </Sheet>
  );
}

import { Alert, Anchor, Button, Group, Text } from "@mantine/core";
import dayjs from "dayjs";
import Link from "next/link";
import classes from "./editor.module.css";
import { stepHref } from "./step-nav";
import { stepOfField } from "./steps";
import type { EditionEditor } from "./use-edition-editor";

const fields = (count: number) => (count === 1 ? "1 field" : `${count} fields`);

/** Where the wrong fields are, as links. */
function Waiting({ id, held }: { id: string; held: string[] }) {
  const steps = [...new Set(held.map(stepOfField))].filter((step) => step !== undefined);
  return steps.map((step, i) => (
    <span key={step.id}>
      {i > 0 && ", "}
      <Anchor component={Link} href={stepHref(id, step.id)} shallow inherit>
        {step.label}
      </Anchor>
    </span>
  ));
}

/** One quiet line for a draft, which saves itself. */
export function SaveLine({ id, editor }: { id: string; editor: EditionEditor }) {
  const { problem, changes, held, savedAt, autosave } = editor;
  if (problem)
    return (
      <Group gap="xs" role="alert">
        <Text size="sm" c="red">
          Not saved: {problem}
        </Text>
        <Button size="compact-sm" variant="default" onClick={() => void autosave()}>
          Try again
        </Button>
      </Group>
    );
  return (
    <Text size="sm" c="dimmed">
      {changes > 0
        ? "Saving"
        : savedAt
          ? `Saved ${dayjs(savedAt).format("HH:mm")}`
          : "This draft saves itself while you type"}
      {held.length > 0 && (
        <>
          {" · "}
          {fields(held.length)} not saved, see <Waiting id={id} held={held} />
        </>
      )}
    </Text>
  );
}

/** A race that is or was listed is saved on purpose, because runners are told. */
export function SaveBar({
  id,
  listed,
  editor,
  saving,
  onSave,
}: {
  id: string;
  listed: boolean;
  editor: EditionEditor;
  saving: boolean;
  onSave: () => void;
}) {
  const { changes, held, problem, discard } = editor;
  if (changes === 0 && held.length === 0) return null;
  return (
    <section className={classes.bar} aria-label="Unsaved changes">
      {problem && (
        <Alert color="red" role="alert" p="xs" mb="xs">
          Not saved: {problem}
        </Alert>
      )}
      <Text size="sm" mb="xs">
        {fields(changes)} changed.{" "}
        {held.length > 0 ? (
          <>
            Needs a fix first: <Waiting id={id} held={held} />
          </>
        ) : listed ? (
          "Runners who saved this race will be told."
        ) : (
          "This race was listed before. Runners who saved it will be told."
        )}
      </Text>
      <Group gap="xs">
        <Button onClick={onSave} loading={saving}>
          Save changes ({changes})
        </Button>
        <Button variant="default" onClick={discard} disabled={saving}>
          Discard
        </Button>
      </Group>
    </section>
  );
}

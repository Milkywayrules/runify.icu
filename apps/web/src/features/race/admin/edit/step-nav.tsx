import { Button, Menu, VisuallyHidden } from "@mantine/core";
import type { EditionDetail } from "@runify/validation";
import {
  IconAlertTriangle,
  IconChevronDown,
  IconCircle,
  IconCircleCheckFilled,
} from "@tabler/icons-react";
import Link from "next/link";
import classes from "./editor.module.css";
import { STEPS, type Step, type StepState, stateWords } from "./steps";

const ICONS = { empty: IconCircle, filled: IconCircleCheckFilled, problem: IconAlertTriangle };

function StateIcon({ state }: { state: StepState }) {
  const Icon = ICONS[state];
  return (
    <Icon
      size={18}
      aria-hidden
      style={{ flexShrink: 0 }}
      color={
        state === "problem"
          ? "var(--mantine-color-red-text)"
          : state === "filled"
            ? "var(--mantine-primary-color-filled)"
            : "var(--mantine-color-dimmed)"
      }
    />
  );
}

interface Props {
  edition: EditionDetail;
  current: Step;
  states: Record<Step["id"], StepState>;
}

export const stepHref = (id: string, step: Step["id"]) => `/admin/races/${id}?step=${step}`;

export function StepNav({ edition, current, states }: Props) {
  const item = (step: Step) => ({
    href: stepHref(edition.id, step.id),
    shallow: true,
    "aria-current": step === current ? ("step" as const) : undefined,
  });
  return (
    <nav aria-label="Steps" className={classes.nav}>
      <Menu width="target" position="bottom-start">
        <Menu.Target>
          <Button
            hiddenFrom="md"
            fullWidth
            variant="default"
            justify="space-between"
            leftSection={<StateIcon state={states[current.id]} />}
            rightSection={<IconChevronDown size={18} aria-hidden />}
          >
            {STEPS.indexOf(current) + 1} of {STEPS.length} {current.label}
            <VisuallyHidden>, choose a step</VisuallyHidden>
          </Button>
        </Menu.Target>
        <Menu.Dropdown>
          {STEPS.map((step) => (
            <Menu.Item
              key={step.id}
              component={Link}
              {...item(step)}
              mih={44}
              fw={step === current ? 700 : 400}
              leftSection={<StateIcon state={states[step.id]} />}
              rightSection={
                <span className={classes.words} data-state={states[step.id]}>
                  {stateWords(step, states[step.id], edition)}
                </span>
              }
            >
              {step.label}
            </Menu.Item>
          ))}
        </Menu.Dropdown>
      </Menu>
      <ol className={`${classes.steps} mantine-visible-from-md`}>
        {STEPS.map((step) => (
          <li key={step.id}>
            <Link className={classes.step} {...item(step)}>
              <StateIcon state={states[step.id]} />
              {step.label}
              <span className={classes.words} data-state={states[step.id]}>
                {stateWords(step, states[step.id], edition)}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

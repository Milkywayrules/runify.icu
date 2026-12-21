import { Anchor, Badge, Center, Group, Loader, Stack, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import type { EditionDetail } from "@runify/validation";
import { IconArrowRight } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Fab } from "@/components/fab";
import { ErrorState } from "@/components/states";
import { api, unwrap } from "@/lib/api";
import { PUBLISH_LABELS } from "@/lib/format";
import { CategorySection } from "../category-section";
import { adminEditionKey } from "../keys";
import { useUnsavedWarning } from "../use-unsaved-warning";
import { BannerStep } from "./banner-step";
import { BasicsStep } from "./basics-step";
import { CheckStep } from "./check-step";
import classes from "./editor.module.css";
import { LinksStep } from "./links-step";
import { PlaceStep } from "./place-step";
import { RacePackStep } from "./race-pack-step";
import { RegistrationStep } from "./registration-step";
import { SaveBar, SaveLine } from "./save-state";
import { StepNav, stepHref } from "./step-nav";
import { STEPS, type Step, stepOfField, stepState } from "./steps";
import { type StepProps, useEditionEditor } from "./use-edition-editor";

interface PageProps {
  /** Parts of other features for a race that is or was listed, on the last step. */
  upkeep?: (edition: EditionDetail) => ReactNode;
}

export function EditionEditPage({ upkeep }: PageProps) {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : null;
  const detail = useQuery({
    queryKey: adminEditionKey(id ?? ""),
    queryFn: () => unwrap(api.race.admin.editions({ id: id ?? "" }).get()),
    enabled: id !== null,
  });

  return (
    <Stack gap="md">
      <Anchor component={Link} href="/admin/races" size="sm">
        All races
      </Anchor>
      {detail.data ? (
        <Editor key={detail.data.id} edition={detail.data} upkeep={upkeep} />
      ) : detail.error ? (
        <ErrorState error={detail.error} retry={() => detail.refetch()} />
      ) : (
        <Center mih={200}>
          <Loader aria-label="Loading" />
        </Center>
      )}
    </Stack>
  );
}

function Editor({ edition, upkeep }: { edition: EditionDetail } & PageProps) {
  const router = useRouter();
  const editor = useEditionEditor(edition);
  const { form, draft } = editor;
  const { allowLeave } = useUnsavedWarning(editor.unsafe);
  const [saving, setSaving] = useState(false);
  const step = STEPS.find((s) => s.id === router.query.step) ?? (STEPS[0] as Step);
  const states = Object.fromEntries(
    STEPS.map((s) => [s.id, stepState(s, form.values, edition, form.errors)]),
  ) as Record<Step["id"], ReturnType<typeof stepState>>;

  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step.id);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the step changes, with the functions of that moment
  useEffect(() => {
    if (shown.current === step.id) return;
    shown.current = step.id;
    void editor.autosave();
    heading.current?.focus({ preventScroll: true });
  }, [step.id]);

  async function save() {
    setSaving(true);
    const ok = await editor.saveAll();
    setSaving(false);
    if (ok) return notifications.show({ message: "Changes saved" });
    const wrong = editor.held.map(stepOfField).find(Boolean);
    if (wrong && !editor.held.some((path) => stepOfField(path) === step))
      await router.push(stepHref(edition.id, wrong.id), undefined, { shallow: true });
  }

  const next = STEPS[STEPS.indexOf(step) + 1];
  return (
    <div className={classes.layout}>
      <Stack gap={6} className={classes.head}>
        <Title order={1} size="h2" style={{ overflowWrap: "anywhere" }}>
          {edition.title}
        </Title>
        <Group gap="xs">
          <Badge variant={edition.publishStatus === "published" ? "filled" : "light"} tt="none">
            {PUBLISH_LABELS[edition.publishStatus]}
          </Badge>
          {edition.publishStatus === "published" && (
            <Anchor component={Link} href={`/races/${edition.slug}`} size="sm">
              View public page
            </Anchor>
          )}
          {draft && <SaveLine id={edition.id} editor={editor} />}
        </Group>
      </Stack>
      <StepNav edition={edition} current={step} states={states} />
      <Stack gap="lg" component="section" aria-labelledby="step-title" style={{ minWidth: 0 }}>
        <Title
          order={2}
          size="h3"
          id="step-title"
          ref={heading}
          tabIndex={-1}
          className={classes.heading}
        >
          {step.label}
        </Title>
        <StepBody
          step={step.id}
          edition={edition}
          editor={editor}
          allowLeave={allowLeave}
          upkeep={!draft && upkeep?.(edition)}
        />
        {/* Both stay in reach at the bottom of the screen, and the next step never covers saving. */}
        <div className={classes.dock}>
          {next && (
            <Fab
              href={stepHref(edition.id, next.id)}
              shallow
              label={`Next: ${next.label}`}
              icon={IconArrowRight}
              iconAfter
            />
          )}
          {!draft && (
            <SaveBar
              id={edition.id}
              listed={edition.publishStatus === "published"}
              editor={editor}
              saving={saving}
              onSave={() => void save()}
            />
          )}
        </div>
      </Stack>
    </div>
  );
}

function StepBody({
  step,
  allowLeave,
  upkeep,
  ...props
}: StepProps & { step: Step["id"]; allowLeave: () => void; upkeep: ReactNode }) {
  switch (step) {
    case "basics":
      return <BasicsStep {...props} />;
    case "place":
      return <PlaceStep {...props} />;
    case "distances":
      return <CategorySection edition={props.edition} apply={props.editor.apply} />;
    case "registration":
      return <RegistrationStep {...props} />;
    case "race-pack":
      return <RacePackStep {...props} />;
    case "banner":
      return <BannerStep {...props} />;
    case "links":
      return <LinksStep {...props} />;
    case "check":
      return <CheckStep {...props} allowLeave={allowLeave} upkeep={upkeep} />;
  }
}

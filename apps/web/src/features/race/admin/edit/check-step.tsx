import { Alert, Anchor, Button, List, Stack, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/router";
import type { ReactNode } from "react";
import { api, unwrap } from "@/lib/api";
import { adminEditionKey, adminEditionListKey } from "../keys";
import { PublishControls } from "../publish-controls";
import { type Missing, missingFor } from "./missing";
import { stepHref } from "./step-nav";
import type { StepProps } from "./use-edition-editor";

interface Props extends StepProps {
  allowLeave: () => void;
  upkeep: ReactNode;
}

export function CheckStep({ edition, editor, allowLeave, upkeep }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { form, draft, held, changes, apply, autosave, inOrder, close } = editor;
  const published = edition.publishStatus === "published";
  const missing = missingFor(form.values, edition);
  const hasLink =
    form.values.links.some((link) => link.url.trim()) ||
    edition.rows.some((row) => row.links.length > 0);

  const publish = useMutation({
    mutationFn: async (publishStatus: "published" | "unpublished") => {
      if (!(await autosave())) throw new Error("The last changes are not saved yet. Try again.");
      await apply(() =>
        unwrap(
          api.race.admin.editions({ id: edition.id })["publish-status"].put({ publishStatus }),
        ),
      );
    },
  });
  const remove = useMutation({
    mutationFn: () =>
      inOrder(async () => {
        await unwrap(api.race.admin.editions({ id: edition.id }).delete());
        close();
      }),
    onSuccess: async () => {
      allowLeave();
      void queryClient.invalidateQueries({ queryKey: adminEditionListKey });
      await router.push("/admin/races");
      queryClient.removeQueries({ queryKey: adminEditionKey(edition.id) });
    },
  });

  const confirmDelete = () =>
    modals.openConfirmModal({
      title: `Delete ${edition.title}?`,
      children: (
        <Text size="sm">
          This removes the race and all of its distances. It cannot be undone. A race that runners
          have saved cannot be deleted; unpublish it instead.
        </Text>
      ),
      labels: { confirm: "Delete race", cancel: "Keep it" },
      confirmProps: { color: "red" },
      onConfirm: () => remove.mutate(),
    });

  const hold =
    held.length > 0
      ? "Some fields need a fix first."
      : !draft && changes > 0
        ? "Save your changes first."
        : undefined;
  const link = ({ step, text }: Missing) => (
    <Anchor component={Link} href={stepHref(edition.id, step)} shallow inherit>
      {text}
    </Anchor>
  );

  return (
    <Stack gap="xl">
      {missing.length > 0 ? (
        <Stack gap="xs">
          <Text>
            Runners will not find this yet.
            {!published && " You can list the race without it."}
          </Text>
          <List spacing={6}>
            {missing.map((item) => (
              <List.Item key={item.text}>{link(item)}</List.Item>
            ))}
          </List>
        </Stack>
      ) : (
        <Text>Everything a runner looks for is there.</Text>
      )}

      <Stack gap="xs" component="section" aria-labelledby="publishing-title">
        <Title order={3} size="h4" id="publishing-title">
          Listing
        </Title>
        {!hasLink && (
          <Text size="sm">
            A race needs a title and at least one link before it can be listed.{" "}
            {link({ step: "links", text: "Add a link" })}
          </Text>
        )}
        <PublishControls
          noun="race"
          status={edition.publishStatus}
          pending={publish.isPending}
          problem={publish.error?.message ?? null}
          hold={hold}
          onChange={(next) => publish.mutate(next)}
        />
      </Stack>

      {upkeep}

      <Stack gap="xs" component="section" aria-labelledby="delete-title">
        <Title order={3} size="h4" id="delete-title">
          Delete this race
        </Title>
        <Text size="sm" c="dimmed">
          {published
            ? "Unpublish it first. A race that a runner has saved cannot be deleted."
            : "Only possible while no runner has saved it."}
        </Text>
        {remove.error && (
          <Alert color="red" role="alert">
            {remove.error.message}
          </Alert>
        )}
        <Button
          color="red"
          variant="light"
          w="fit-content"
          loading={remove.isPending}
          disabled={published}
          onClick={confirmDelete}
        >
          Delete race
        </Button>
      </Stack>
    </Stack>
  );
}

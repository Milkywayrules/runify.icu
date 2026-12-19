import {
  Alert,
  Anchor,
  Badge,
  Button,
  Center,
  Group,
  Loader,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import type { EditionDetail } from "@runify/validation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/router";
import { ErrorState } from "@/components/states";
import { api, RequestError, unwrap } from "@/lib/api";
import { EVENT_STATUS_LABELS, SPORT_LABELS } from "@/lib/format";
import { CategorySection } from "./category-section";
import { EditionInputs } from "./edition-inputs";
import { editionPayload, editionToValues, validateEdition } from "./edition-values";
import { changedFields } from "./field-errors";
import { adminEditionKey, adminEditionsKey } from "./keys";
import { PublishControls } from "./publish-controls";
import { useUnsavedWarning } from "./use-unsaved-warning";

export function EditionEditPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : null;
  const detail = useQuery({
    queryKey: adminEditionKey(id ?? ""),
    queryFn: () => unwrap(api.race.admin.editions({ id: id ?? "" }).get()),
    enabled: id !== null,
  });

  return (
    <Stack gap="lg" maw={760}>
      <Anchor component={Link} href="/admin/races" size="sm">
        All races
      </Anchor>
      {detail.error ? (
        <ErrorState error={detail.error} retry={() => detail.refetch()} />
      ) : !detail.data ? (
        <Center mih={200}>
          <Loader aria-label="Loading" />
        </Center>
      ) : (
        <Editor edition={detail.data} />
      )}
    </Stack>
  );
}

function Editor({ edition }: { edition: EditionDetail }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm({
    initialValues: editionToValues(edition),
    validate: validateEdition,
  });
  const baseline = editionPayload(editionToValues(edition));
  const changes = changedFields(editionPayload(form.values), baseline);
  const dirty = Object.keys(changes).length > 0;
  const { allowLeave } = useUnsavedWarning(dirty);
  const published = edition.publishStatus === "published";

  const accept = async (next: EditionDetail) => {
    queryClient.setQueryData(adminEditionKey(edition.id), next);
    await queryClient.invalidateQueries({ queryKey: adminEditionsKey });
  };

  const save = useMutation({
    mutationFn: () => unwrap(api.race.admin.editions({ id: edition.id }).patch(changes)),
    onSuccess: async (next) => {
      await accept(next);
      form.setValues(editionToValues(next));
      notifications.show({ message: "Changes saved" });
    },
    onError: (error) => {
      if (error instanceof RequestError) form.setErrors(error.fields);
    },
  });
  const publish = useMutation({
    mutationFn: (publishStatus: "published" | "unpublished") =>
      unwrap(api.race.admin.editions({ id: edition.id })["publish-status"].put({ publishStatus })),
    onSuccess: accept,
  });
  const remove = useMutation({
    mutationFn: () => unwrap(api.race.admin.editions({ id: edition.id }).delete()),
    onSuccess: async () => {
      allowLeave();
      await queryClient.invalidateQueries({ queryKey: adminEditionsKey });
      queryClient.removeQueries({ queryKey: adminEditionKey(edition.id) });
      await router.push("/admin/races");
    },
  });

  const confirmDelete = () =>
    modals.openConfirmModal({
      title: `Delete ${edition.title}?`,
      children: (
        <Text size="sm">
          This removes the race and all of its categories. It cannot be undone. A race that runners
          have saved cannot be deleted; unpublish it instead.
        </Text>
      ),
      labels: { confirm: "Delete race", cancel: "Keep it" },
      confirmProps: { color: "red" },
      onConfirm: () => remove.mutate(),
    });

  return (
    <>
      <Stack gap="xs">
        <Title order={1} size="h2" style={{ overflowWrap: "anywhere" }}>
          {edition.title}
        </Title>
        <Group gap="xs">
          <Badge variant="light" tt="none">
            {SPORT_LABELS[edition.sport]}
          </Badge>
          {edition.eventStatus !== "scheduled" && (
            <Badge color="red" variant="filled" tt="none">
              {EVENT_STATUS_LABELS[edition.eventStatus]}
            </Badge>
          )}
          {published && (
            <Anchor component={Link} href={`/races/${edition.slug}`} size="sm">
              View public page
            </Anchor>
          )}
        </Group>
      </Stack>

      <Stack gap="xs" component="section" aria-labelledby="publishing-title">
        <Title order={2} size="h3" id="publishing-title">
          Publishing
        </Title>
        <Text size="sm" c="dimmed">
          Drafts are private to race admins. Published races are listed for everyone. Unpublished
          races were listed once and are now hidden.
        </Text>
        <PublishControls
          noun="race"
          status={edition.publishStatus}
          pending={publish.isPending}
          problem={publish.error?.message ?? null}
          hold={dirty ? "Save your changes first. Publishing uses the saved version." : undefined}
          onChange={(next) => publish.mutate(next)}
        />
      </Stack>

      <form
        onSubmit={form.onSubmit(() => save.mutate())}
        noValidate
        aria-labelledby="details-title"
      >
        <Stack gap="md">
          <Title order={2} size="h3" id="details-title">
            Details
          </Title>
          {published && (
            <Alert variant="light" color="gray">
              This race is published. Runners who saved it will be told about changes you save here.
            </Alert>
          )}
          {save.error && (
            <Alert color="red" role="alert">
              {save.error.message}
            </Alert>
          )}
          <EditionInputs form={form} full />
          <Group>
            <Button type="submit" loading={save.isPending} disabled={!dirty}>
              Save changes
            </Button>
            <Button
              variant="default"
              disabled={!dirty || save.isPending}
              onClick={() => form.setValues(editionToValues(edition))}
            >
              Discard changes
            </Button>
            {dirty && (
              <Text size="sm" c="dimmed">
                Unsaved changes
              </Text>
            )}
          </Group>
        </Stack>
      </form>

      <CategorySection edition={edition} />

      <Stack gap="xs" component="section" aria-labelledby="delete-title">
        <Title order={2} size="h3" id="delete-title">
          Delete this race
        </Title>
        <Text size="sm" c="dimmed">
          Only possible when the race is not published and no runner has saved it.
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
        {published && (
          <Text size="sm" c="dimmed">
            Unpublish it first.
          </Text>
        )}
      </Stack>
    </>
  );
}

import { Alert, Anchor, Button, Group, Stack, Title } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/router";
import { api, RequestError, unwrap } from "@/lib/api";
import { EditionInputs } from "./edition-inputs";
import { editionPayload, emptyEdition, validateEdition } from "./edition-values";
import { adminEditionKey, adminEditionsKey } from "./keys";
import { useUnsavedWarning } from "./use-unsaved-warning";

export function EditionNewPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm({ initialValues: emptyEdition, validate: validateEdition });
  const { allowLeave } = useUnsavedWarning(form.isDirty());

  const create = useMutation({
    mutationFn: (values: typeof form.values) =>
      unwrap(api.race.admin.editions.post(editionPayload(values))),
    onSuccess: async (detail) => {
      queryClient.setQueryData(adminEditionKey(detail.id), detail);
      await queryClient.invalidateQueries({ queryKey: adminEditionsKey });
      allowLeave();
      await router.push(`/admin/races/${detail.id}`);
    },
    onError: (error) => {
      if (error instanceof RequestError) form.setErrors(error.fields);
    },
  });

  return (
    <Stack gap="md" maw={720}>
      <Anchor component={Link} href="/admin/races" size="sm">
        All races
      </Anchor>
      <Title order={1} size="h2">
        Add a race
      </Title>
      <form onSubmit={form.onSubmit((values) => create.mutate(values))} noValidate>
        <Stack gap="md">
          {create.error && (
            <Alert color="red" role="alert">
              {create.error.message}
            </Alert>
          )}
          <EditionInputs form={form} full={false} />
          <Group>
            <Button type="submit" loading={create.isPending}>
              Create draft
            </Button>
            <Button component={Link} href="/admin/races" variant="default">
              Cancel
            </Button>
          </Group>
          <Alert variant="light" color="gray">
            The race starts as a draft. After saving you can add the time zone, links, categories
            and publish it.
          </Alert>
        </Stack>
      </form>
    </Stack>
  );
}

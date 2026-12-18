import { Alert, Button, Group, Modal, Radio, Select, Stack, Text, Textarea } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useDebouncedValue } from "@mantine/hooks";
import type { AdminSuggestion } from "@runify/validation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api, RequestError, unwrap } from "@/lib/api";
import { formatDates } from "@/lib/format";

interface Props {
  suggestion: AdminSuggestion;
  action: "accept" | "reject";
  onClose: () => void;
  onDone: (suggestion: AdminSuggestion) => void;
}

export function ReviewModal({ suggestion, action, onClose, onDone }: Props) {
  const accepting = action === "accept";
  const [search, setSearch] = useState(suggestion.eventName);
  const [q] = useDebouncedValue(search.trim(), 300);
  const form = useForm({
    initialValues: { target: "new", editionId: "", note: "" },
    validate: {
      editionId: (value, values) =>
        accepting && values.target === "existing" && !value ? "Pick the race" : null,
      note: (value) =>
        !accepting && value.trim().length < 3 ? "Tell the runner why, in a few words" : null,
    },
  });
  const existing = accepting && form.values.target === "existing";

  const editions = useQuery({
    queryKey: ["admin", "editions", "pick", q],
    queryFn: () =>
      unwrap(api.race.admin.editions.get({ query: { page: 1, pageSize: 20, q: q || undefined } })),
    enabled: existing,
  });
  const options = (editions.data?.items ?? []).map((e) => ({
    value: e.id,
    label: `${e.title} (${formatDates(e.startDate, e.endDate)})`,
  }));

  const submit = useMutation({
    mutationFn: (values: typeof form.values) => {
      const reviewNote = values.note.trim();
      const target = api.race.admin.suggestions({ id: suggestion.id });
      return accepting
        ? unwrap(
            target.accept.post({
              editionId: existing ? values.editionId : undefined,
              reviewNote,
            }),
          )
        : unwrap(target.reject.post({ reviewNote }));
    },
    onSuccess: onDone,
    onError: (error) => {
      if (error instanceof RequestError) form.setErrors(error.fields);
    },
  });

  return (
    <Modal
      opened
      onClose={onClose}
      title={accepting ? `Accept ${suggestion.eventName}` : `Reject ${suggestion.eventName}`}
    >
      <form onSubmit={form.onSubmit((values) => submit.mutate(values))} noValidate>
        <Stack gap="md">
          {submit.error && (
            <Alert color="red" role="alert">
              {submit.error.message}
            </Alert>
          )}
          {accepting && (
            <Radio.Group label="What should happen" {...form.getInputProps("target")}>
              <Stack gap="xs" mt="xs">
                <Radio
                  value="new"
                  label="Create a new draft race"
                  description="Uses the name, sport, city and link from the suggestion. Nothing is published."
                />
                <Radio
                  value="existing"
                  label="Link it to a race that already exists"
                  description="Use this when the race is already in the catalog."
                />
              </Stack>
            </Radio.Group>
          )}
          {existing && (
            <Select
              label="Race"
              placeholder="Search by title"
              searchable
              data={options}
              searchValue={search}
              onSearchChange={setSearch}
              filter={({ options }) => options}
              nothingFoundMessage={editions.isFetching ? "Searching" : "No race found"}
              {...form.getInputProps("editionId")}
            />
          )}
          <Textarea
            label={accepting ? "Note to the runner (optional)" : "Note to the runner"}
            description={
              accepting ? undefined : "Required. The runner sees this note in their inbox."
            }
            autosize
            minRows={3}
            maxLength={1000}
            required={!accepting}
            {...form.getInputProps("note")}
          />
          {!accepting && (
            <Text size="sm" c="dimmed">
              The suggestion is closed and nothing is added to the catalog.
            </Text>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose} disabled={submit.isPending}>
              Cancel
            </Button>
            <Button type="submit" color={accepting ? undefined : "red"} loading={submit.isPending}>
              {accepting ? "Accept suggestion" : "Reject suggestion"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

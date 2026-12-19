import { Alert, Button, Select, Stack, Textarea, TextInput } from "@mantine/core";
import { type FormErrors, useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { SPORTS, type Sport, SubmitSuggestion } from "@runify/validation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, RequestError, unwrap } from "@/lib/api";
import { SPORT_LABELS } from "@/lib/format";
import { suggestionsKey } from "./keys";

const initialValues = {
  eventName: "",
  link: "",
  sport: null as Sport | null,
  city: "",
  dateText: "",
  note: "",
};

/** The shared schema's own wording, with plainer text for length rules. */
function validate(values: typeof initialValues): FormErrors {
  const result = SubmitSuggestion.safeParse(values);
  if (result.success) return {};
  const errors: FormErrors = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0]);
    if (field in errors) continue;
    errors[field] =
      issue.code === "too_small" && field === "eventName"
        ? values.eventName.trim()
          ? `Use at least ${issue.minimum} characters`
          : "Enter the race name"
        : issue.code === "too_big"
          ? `Use at most ${issue.maximum} characters`
          : issue.message;
  }
  return errors;
}

export function SuggestForm() {
  const queryClient = useQueryClient();
  const [problem, setProblem] = useState<string | null>(null);
  const form = useForm({
    initialValues,
    validate,
  });
  const submit = useMutation({
    mutationFn: (values: typeof initialValues) => unwrap(api.race.suggestions.post(values)),
    onSuccess: () => {
      form.reset();
      setProblem(null);
      notifications.show({
        message: "Thanks. A race admin will look at your suggestion.",
        color: "course",
      });
      return queryClient.invalidateQueries({ queryKey: suggestionsKey });
    },
    onError: (error) => {
      if (error instanceof RequestError && Object.keys(error.fields).length > 0)
        form.setErrors(error.fields);
      else setProblem(error.message);
    },
  });

  return (
    <form onSubmit={form.onSubmit((values) => submit.mutate(values))} noValidate>
      <Stack gap="sm" maw={560}>
        {problem && (
          <Alert color="red" title="Could not send your suggestion" role="alert">
            {problem}
          </Alert>
        )}
        <TextInput
          label="Race name"
          required
          maxLength={160}
          {...form.getInputProps("eventName")}
        />
        <TextInput
          label="Link to the race"
          description="The official page or the registration page."
          type="url"
          required
          placeholder="https://"
          {...form.getInputProps("link")}
        />
        <Select
          label="Sport"
          placeholder="Not sure"
          clearable
          data={SPORTS.map((value) => ({ value, label: SPORT_LABELS[value] }))}
          {...form.getInputProps("sport")}
        />
        <TextInput label="City" maxLength={80} {...form.getInputProps("city")} />
        <TextInput
          label="When"
          description="A date or a rough time, for example 24 October 2027 or late 2027."
          maxLength={80}
          {...form.getInputProps("dateText")}
        />
        <Textarea
          label="Anything else we should know"
          autosize
          minRows={2}
          maxRows={6}
          {...form.getInputProps("note")}
        />
        <Button type="submit" loading={submit.isPending} w="fit-content">
          Send suggestion
        </Button>
      </Stack>
    </form>
  );
}

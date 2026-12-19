import { Alert, Button, Stack, Text, Textarea } from "@mantine/core";
import { useForm } from "@mantine/form";
import { ReportMistake } from "@runify/validation";
import { useMutation } from "@tanstack/react-query";
import { Sheet } from "@/components/sheet";
import { api, RequestError, unwrap } from "@/lib/api";

const MAX = 1_000;

interface Props {
  editionId: string;
  title: string;
  onClose: () => void;
}

export function ReportSheet({ editionId, title, onClose }: Props) {
  const form = useForm({
    initialValues: { text: "" },
    validate: (values) => {
      const result = ReportMistake.safeParse(values);
      if (result.success) return {};
      return { text: "Say what is wrong, in at least 5 characters" };
    },
  });
  const send = useMutation({
    mutationFn: (values: { text: string }) =>
      unwrap(api.race.reports.post({ ...values, editionId })),
    onError: (error) => {
      if (error instanceof RequestError) form.setErrors(error.fields);
    },
  });
  // The API's 409 wording is shown as is; field errors stay on the field.
  const problem = send.error && !form.errors.text ? send.error.message : null;

  return (
    <Sheet opened onClose={onClose} title={`Report a mistake in ${title}`}>
      {send.isSuccess ? (
        <Stack gap="sm">
          <Text role="status">Thank you. We will tell you in your inbox.</Text>
          <Button variant="default" w="fit-content" onClick={onClose}>
            Close
          </Button>
        </Stack>
      ) : (
        <form onSubmit={form.onSubmit((values) => send.mutate(values))} noValidate>
          <Stack gap="sm">
            {problem && (
              <Alert color="red" role="alert">
                {problem}
              </Alert>
            )}
            <Textarea
              label="What is wrong?"
              description="A race admin will check it and you will hear back."
              autosize
              minRows={3}
              maxRows={8}
              maxLength={MAX}
              data-autofocus
              {...form.getInputProps("text")}
            />
            <Button type="submit" loading={send.isPending} w="fit-content">
              Send report
            </Button>
          </Stack>
        </form>
      )}
    </Sheet>
  );
}

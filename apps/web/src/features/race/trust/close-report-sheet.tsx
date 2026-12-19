import { Alert, Button, Group, Radio, Stack, Text, Textarea } from "@mantine/core";
import { useForm } from "@mantine/form";
import type { RaceReport } from "@runify/validation";
import { useMutation } from "@tanstack/react-query";
import { Sheet } from "@/components/sheet";
import { api, RequestError, unwrap } from "@/lib/api";

interface Props {
  report: RaceReport;
  onClose: () => void;
  onDone: () => void;
}

export function CloseReportSheet({ report, onClose, onDone }: Props) {
  const form = useForm({ initialValues: { outcome: "fixed", note: "" } });
  const close = useMutation({
    mutationFn: (values: typeof form.values) =>
      unwrap(
        api.race.admin.reports({ id: report.id }).put({
          outcome: values.outcome === "fixed" ? "fixed" : "not_a_mistake",
          note: values.note.trim() || null,
        }),
      ),
    onSuccess: onDone,
    onError: (error) => {
      if (error instanceof RequestError) form.setErrors(error.fields);
    },
  });
  return (
    <Sheet opened onClose={onClose} title={`Close report on ${report.editionTitle}`}>
      <form onSubmit={form.onSubmit((values) => close.mutate(values))} noValidate>
        <Stack gap="md">
          {close.error && !form.errors.note && (
            <Alert color="red" role="alert">
              {close.error.message}
            </Alert>
          )}
          <Text size="sm" style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
            {report.text}
          </Text>
          <Radio.Group label="Outcome" {...form.getInputProps("outcome")}>
            <Stack gap="xs" mt="xs">
              <Radio value="fixed" label="Fixed" />
              <Radio value="not_a_mistake" label="Not a mistake" />
            </Stack>
          </Radio.Group>
          <Textarea
            label="Note to the runner (optional)"
            description="The runner will read this in their inbox."
            autosize
            minRows={3}
            maxLength={500}
            {...form.getInputProps("note")}
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose} disabled={close.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={close.isPending}>
              Close report
            </Button>
          </Group>
        </Stack>
      </form>
    </Sheet>
  );
}

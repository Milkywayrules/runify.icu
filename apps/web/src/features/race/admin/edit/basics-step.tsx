import { Select, Stack, Textarea, TextInput } from "@mantine/core";
import { SPORTS } from "@runify/validation";
import { SPORT_LABELS } from "@/lib/format";
import type { StepProps } from "./use-edition-editor";

export const sportOptions = SPORTS.map((value) => ({ value, label: SPORT_LABELS[value] }));

export function BasicsStep({ editor: { form } }: StepProps) {
  return (
    <Stack gap="md">
      <TextInput
        label="Title"
        description="Include the year, for example Jakarta Marathon 2027"
        required
        maxLength={160}
        {...form.getInputProps("title")}
      />
      <Select
        label="Sport"
        required
        allowDeselect={false}
        data={sportOptions}
        {...form.getInputProps("sport")}
      />
      <TextInput label="Organizer" maxLength={160} {...form.getInputProps("organizerName")} />
      <Textarea
        label="Description"
        description="Plain text"
        autosize
        minRows={4}
        maxRows={14}
        maxLength={10_000}
        {...form.getInputProps("description")}
      />
      <TextInput
        label="Source link"
        description="Where you found the details. Only race admins see it."
        placeholder="https://"
        inputMode="url"
        maxLength={2048}
        {...form.getInputProps("sourceUrl")}
      />
    </Stack>
  );
}

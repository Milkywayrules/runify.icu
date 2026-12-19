import { Anchor, List, Select, SimpleGrid, Stack, Text, Textarea, TextInput } from "@mantine/core";
import Link from "next/link";
import { formatDates } from "@/lib/format";
import { DateField } from "./date-field";
import { stepHref } from "./step-nav";
import type { StepProps } from "./use-edition-editor";

const proxyOptions = [
  { value: "allowed", label: "Yes" },
  { value: "not_allowed", label: "No" },
];

export function RacePackStep({ edition, editor: { form } }: StepProps) {
  const own = edition.rows.filter((row) => row.racePackStartsOn);
  return (
    <Stack gap="md">
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <DateField label="Collection starts" {...form.getInputProps("racePackStartsOn")} />
        <DateField label="Collection ends" {...form.getInputProps("racePackEndsOn")} />
      </SimpleGrid>
      <Text size="sm" c="dimmed">
        {own.length > 0 ? "These distances have their own days. " : "Different days per distance? "}
        <Anchor component={Link} href={stepHref(edition.id, "distances")} shallow inherit>
          Change them under Distances
        </Anchor>
      </Text>
      {own.length > 0 && (
        <List size="sm">
          {own.map((row) => (
            <List.Item key={row.id}>
              {row.name}: {formatDates(row.racePackStartsOn, row.racePackEndsOn)}
            </List.Item>
          ))}
        </List>
      )}
      <TextInput
        label="Collection venue"
        maxLength={160}
        {...form.getInputProps("racePackVenue")}
      />
      <Select
        label="Can someone else collect it?"
        placeholder="Not stated"
        clearable
        data={proxyOptions}
        {...form.getInputProps("racePackProxy")}
      />
      <Textarea
        label="Collection details"
        description="Opening hours, what to bring, and what a helper needs"
        autosize
        minRows={3}
        maxRows={10}
        maxLength={2_000}
        {...form.getInputProps("racePackInfo")}
      />
    </Stack>
  );
}

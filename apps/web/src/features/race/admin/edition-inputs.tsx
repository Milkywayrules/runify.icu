import { Group, Select, SimpleGrid, Stack, Text, Textarea, TextInput } from "@mantine/core";
import { DateInput } from "@mantine/dates";
import type { UseFormReturnType } from "@mantine/form";
import { EVENT_STATUSES, SPORTS } from "@runify/validation";
import { EVENT_STATUS_LABELS, SPORT_LABELS } from "@/lib/format";
import type { EditionValues } from "./edition-values";
import { LinksEditor } from "./links-editor";

const TIMEZONES = [...Intl.supportedValuesOf("timeZone"), "UTC"];
const sportOptions = SPORTS.map((value) => ({ value, label: SPORT_LABELS[value] }));
const statusOptions = EVENT_STATUSES.map((value) => ({
  value,
  label: EVENT_STATUS_LABELS[value],
}));

const proxyOptions = [
  { value: "allowed", label: "Yes" },
  { value: "not_allowed", label: "No" },
];

interface Props {
  form: UseFormReturnType<EditionValues>;
  /** The short version asks only what is needed to start a draft. */
  full: boolean;
}

export function EditionInputs({ form, full }: Props) {
  const date = (field: keyof EditionValues, label: string) => (
    <DateInput
      label={label}
      placeholder="Pick a date"
      valueFormat="D MMM YYYY"
      clearable
      {...form.getInputProps(field)}
    />
  );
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
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        {date("startDate", "Start date")}
        {date("endDate", "End date")}
      </SimpleGrid>
      {full && (
        <SimpleGrid cols={{ base: 1, xs: 2 }}>
          <Select
            label="Time zone"
            searchable
            allowDeselect={false}
            data={TIMEZONES}
            {...form.getInputProps("timezone")}
          />
          <Select
            label="Event status"
            allowDeselect={false}
            data={statusOptions}
            description="Postponed and cancelled races stay listed with a badge"
            {...form.getInputProps("eventStatus")}
          />
        </SimpleGrid>
      )}
      <TextInput label="Venue" maxLength={160} {...form.getInputProps("venue")} />
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <TextInput label="City" maxLength={80} {...form.getInputProps("city")} />
        <TextInput label="Province" maxLength={80} {...form.getInputProps("province")} />
      </SimpleGrid>
      <Group grow align="flex-start" wrap="wrap">
        {full && (
          <TextInput
            label="Country"
            description="Two-letter code, for example ID"
            maxLength={2}
            maw={{ base: "100%", xs: 160 }}
            {...form.getInputProps("country")}
          />
        )}
        <TextInput label="Organizer" maxLength={160} {...form.getInputProps("organizerName")} />
      </Group>
      {full && (
        <>
          <Textarea
            label="Description"
            description="Plain text"
            autosize
            minRows={3}
            maxRows={12}
            maxLength={10_000}
            {...form.getInputProps("description")}
          />
          <SimpleGrid cols={{ base: 1, xs: 2 }}>
            {date("registrationOpensOn", "Registration opens")}
            {date("registrationClosesOn", "Registration closes")}
          </SimpleGrid>
          <Stack gap="sm" component="fieldset" p={0} m={0} style={{ border: 0, minWidth: 0 }}>
            <Text component="legend" fw={500} size="sm" p={0} pb={4}>
              Race pack collection
            </Text>
            <SimpleGrid cols={{ base: 1, xs: 2 }}>
              {date("racePackStartsOn", "Collection starts")}
              {date("racePackEndsOn", "Collection ends")}
            </SimpleGrid>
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
              minRows={2}
              maxRows={8}
              maxLength={2_000}
              {...form.getInputProps("racePackInfo")}
            />
          </Stack>
          <LinksEditor
            links={form.values.links}
            errors={form.errors}
            onChange={(links) => form.setFieldValue("links", links)}
            description="A race needs at least one link, here or on a category, before it can be published."
          />
        </>
      )}
    </Stack>
  );
}

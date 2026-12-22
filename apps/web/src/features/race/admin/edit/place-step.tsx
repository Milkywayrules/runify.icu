import { Input, SegmentedControl, Select, SimpleGrid, Stack, TextInput } from "@mantine/core";
import { MonthPickerInput } from "@mantine/dates";
import { EVENT_STATUSES } from "@runify/validation";
import { EVENT_STATUS_LABELS } from "@/lib/format";
import { CountrySelect } from "./country-select";
import { DateField } from "./date-field";
import { MapField } from "./map-field";
import { RegionFields } from "./region-fields";
import type { StepProps } from "./use-edition-editor";

const INDONESIA = [
  { value: "Asia/Jakarta", label: "WIB (Jakarta)" },
  { value: "Asia/Makassar", label: "WITA (Bali, Makassar)" },
  { value: "Asia/Jayapura", label: "WIT (Jayapura)" },
];
const TIMEZONES = [
  { group: "Indonesia", items: INDONESIA },
  {
    group: "Elsewhere",
    items: [...Intl.supportedValuesOf("timeZone"), "UTC"]
      .filter((zone) => !INDONESIA.some(({ value }) => value === zone))
      .map((value) => ({ value, label: value.replaceAll("_", " ") })),
  },
];
const statusOptions = EVENT_STATUSES.map((value) => ({
  value,
  label: EVENT_STATUS_LABELS[value],
}));

export function PlaceStep({ editor: { form } }: StepProps) {
  const { dateMode, expectedMonth, country } = form.values;
  return (
    <Stack gap="md">
      <Input.Wrapper label="When is it?" labelElement="div">
        <SegmentedControl
          aria-label="When is it?"
          fullWidth
          value={dateMode}
          onChange={(mode) => form.setFieldValue("dateMode", mode === "month" ? "month" : "date")}
          data={[
            { value: "date", label: "The date is known" },
            { value: "month", label: "Only the month" },
          ]}
        />
      </Input.Wrapper>
      {dateMode === "date" ? (
        <SimpleGrid cols={{ base: 1, xs: 2 }}>
          <DateField label="Start date" {...form.getInputProps("startDate")} />
          <DateField
            label="End date"
            description="Only when it takes more than one day"
            inputWrapperOrder={["label", "input", "description", "error"]}
            {...form.getInputProps("endDate")}
          />
        </SimpleGrid>
      ) : (
        <MonthPickerInput
          label="Expected month"
          description="Runners see this as “Around July 2028”, without a countdown"
          placeholder="Pick a month"
          clearable
          value={expectedMonth ? `${expectedMonth}-01` : null}
          error={form.errors.expectedMonth}
          onChange={(value) => form.setFieldValue("expectedMonth", value?.slice(0, 7) ?? null)}
        />
      )}
      <SimpleGrid cols={{ base: 1, xs: 2 }}>
        <Select
          label="Event status"
          description="Postponed and cancelled races stay listed"
          inputWrapperOrder={["label", "input", "description", "error"]}
          allowDeselect={false}
          data={statusOptions}
          {...form.getInputProps("eventStatus")}
        />
        <Select
          label="Time zone"
          searchable
          allowDeselect={false}
          data={TIMEZONES}
          {...form.getInputProps("timezone")}
        />
      </SimpleGrid>
      <CountrySelect
        value={country}
        error={form.errors.country}
        onChange={(value) => form.setFieldValue("country", value)}
      />
      <RegionFields form={form} />
      <TextInput
        label="Venue"
        description="Where the race starts"
        maxLength={160}
        {...form.getInputProps("venue")}
      />
      <MapField
        value={form.values.mapEmbedUrl}
        error={form.errors.mapEmbedUrl}
        onChange={(value) => form.setFieldValue("mapEmbedUrl", value)}
      />
    </Stack>
  );
}

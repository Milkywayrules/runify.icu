import { Group, Select } from "@mantine/core";
import { countries } from "country-flag-icons";
import type { ReactNode } from "react";
import { Flag } from "@/components/flag";

const names = new Intl.DisplayNames(["en"], { type: "region" });
/** Flags exist for a few places that are no country, such as the EU. */
const options = countries
  .filter((code) => /^(?!EU|UN|AC|TA|IC|X[AOCB])[A-Z]{2}$/.test(code) && names.of(code) !== code)
  .map((value) => ({ value, label: names.of(value) ?? value }))
  .sort((a, b) => (a.value === "ID" ? -1 : b.value === "ID" ? 1 : a.label.localeCompare(b.label)));

interface Props {
  value: string;
  error: ReactNode;
  onChange: (value: string) => void;
}

export function CountrySelect({ value, error, onChange }: Props) {
  return (
    <Select
      label="Country"
      searchable
      allowDeselect={false}
      nothingFoundMessage="No country with this name"
      data={options}
      value={value}
      error={error}
      onChange={(next) => next && onChange(next)}
      leftSection={<Flag country={value} decorative />}
      renderOption={({ option }) => (
        <Group gap="sm" wrap="nowrap">
          <Flag country={option.value} decorative />
          {option.label}
        </Group>
      )}
    />
  );
}

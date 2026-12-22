import { Button, Select, Stack, Switch } from "@mantine/core";
import { MonthPickerInput } from "@mantine/dates";
import { CATALOG_SORTS, type CatalogQuery, SPORTS } from "@runify/validation";
import { useState } from "react";
import { Sheet } from "@/components/sheet";
import { SPORT_LABELS } from "@/lib/format";
import { NO_FILTERS } from "./search";

const SORT_LABELS: Record<(typeof CATALOG_SORTS)[number], string> = {
  date: "Date, soonest first",
  title: "Title, A to Z",
};
const monthValue = (month: string | undefined) => (month ? `${month}-01` : null);
const monthOf = (date: string | null) => date?.slice(0, 7);

export interface FilterProps {
  query: CatalogQuery;
  cities: string[];
  onChange: (change: Partial<CatalogQuery>) => void;
}

export function FilterFields({ query, cities, onChange }: FilterProps) {
  return (
    <>
      <Select
        label="Sport"
        placeholder="All sports"
        clearable
        data={SPORTS.map((value) => ({ value, label: SPORT_LABELS[value] }))}
        value={query.sport ?? null}
        onChange={(value) => onChange({ sport: SPORTS.find((s) => s === value) })}
      />
      <Select
        label="City"
        placeholder="All cities"
        clearable
        searchable
        nothingFoundMessage="No such city"
        data={cities}
        value={query.city ?? null}
        onChange={(value) => onChange({ city: value ?? undefined })}
      />
      <MonthPickerInput
        label="From month"
        placeholder="Any"
        clearable
        valueFormat="MMM YYYY"
        value={monthValue(query.from)}
        onChange={(value) => onChange({ from: monthOf(value) })}
      />
      <MonthPickerInput
        label="To month"
        placeholder="Any"
        clearable
        valueFormat="MMM YYYY"
        value={monthValue(query.to)}
        onChange={(value) => onChange({ to: monthOf(value) })}
      />
      <Select
        label="Sort by"
        allowDeselect={false}
        data={CATALOG_SORTS.map((value) => ({ value, label: SORT_LABELS[value] }))}
        value={query.sort}
        onChange={(value) => onChange({ sort: CATALOG_SORTS.find((s) => s === value) ?? "date" })}
      />
      <Switch
        label="Include past races"
        checked={query.includePast}
        onChange={(e) => onChange({ includePast: e.currentTarget.checked })}
      />
    </>
  );
}

/** Keeps the choices to itself until they are applied, so the list behind it does not jump. */
export function FilterSheet({
  query,
  cities,
  opened,
  onClose,
  onApply,
}: {
  query: CatalogQuery;
  cities: string[];
  opened: boolean;
  onClose: () => void;
  onApply: (query: CatalogQuery) => Promise<unknown>;
}) {
  const [draft, setDraft] = useState(query);
  const [wasOpen, setWasOpen] = useState(opened);
  if (wasOpen !== opened) {
    setWasOpen(opened);
    if (opened) setDraft(query);
  }
  return (
    <Sheet
      opened={opened}
      onClose={onClose}
      title="Filters"
      footer={
        <Button
          fullWidth
          // In this order: closing looks at the address that applying leaves behind.
          onClick={() => onApply(draft).then(onClose)}
        >
          Show races
        </Button>
      }
    >
      <Stack gap="sm">
        <FilterFields
          query={draft}
          cities={cities}
          onChange={(change) => setDraft({ ...draft, ...change })}
        />
        <Button variant="subtle" onClick={() => setDraft({ ...draft, ...NO_FILTERS })}>
          Reset filters
        </Button>
      </Stack>
    </Sheet>
  );
}

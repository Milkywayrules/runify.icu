import {
  Anchor,
  Autocomplete,
  Button,
  Group,
  NumberInput,
  Paper,
  SimpleGrid,
  Stack,
  Text,
} from "@mantine/core";
import type { UseFormReturnType } from "@mantine/form";
import type { CategoryRow, EditionDetail } from "@runify/validation";
import dayjs from "dayjs";
import Link from "next/link";
import type { ReactNode } from "react";
import { DateField } from "./date-field";
import type { EditionValues, PhaseValue, PriceValue } from "./edition-values";
import { stepHref } from "./step-nav";
import type { StepProps } from "./use-edition-editor";

const MAX_PHASES = 12;
const NAMES = ["Early bird", "Presale", "Normal", "Late"];
const noPrice: PriceValue = { fee: "", quota: "" };

export function RegistrationStep({ edition, editor: { form } }: StepProps) {
  const { phases, registrationOpensOn, registrationClosesOn } = form.values;
  const add = () => {
    const last = phases.at(-1);
    const opensOn = last
      ? last.closesOn && dayjs(last.closesOn).add(1, "day").format("YYYY-MM-DD")
      : registrationOpensOn;
    const phase: PhaseValue = {
      id: crypto.randomUUID(),
      name: "",
      opensOn,
      closesOn: last ? null : registrationClosesOn,
      prices: {},
    };
    form.setFieldValue("phases", [...phases, phase]);
  };

  return (
    <Stack gap="md">
      {phases.length === 0 ? (
        <>
          <SimpleGrid cols={{ base: 1, xs: 2 }}>
            <DateField label="Registration opens" {...form.getInputProps("registrationOpensOn")} />
            <DateField
              label="Registration closes"
              {...form.getInputProps("registrationClosesOn")}
            />
          </SimpleGrid>
          <Text size="sm" c="dimmed">
            Does the price change over time, such as an early bird? Add a phase for each part.
          </Text>
        </>
      ) : (
        <>
          <Text size="sm" c="dimmed">
            The registration dates and the lowest and highest fee follow from these phases.
          </Text>
          {edition.rows.length === 0 && (
            <Text size="sm">
              <Anchor component={Link} href={stepHref(edition.id, "distances")} shallow inherit>
                Add the distances
              </Anchor>{" "}
              to give each its price and quota.
            </Text>
          )}
          {phases.map((phase, index) => (
            <PhaseCard key={phase.id} form={form} phase={phase} index={index} rows={edition.rows} />
          ))}
        </>
      )}
      <Button
        variant="default"
        w="fit-content"
        disabled={phases.length >= MAX_PHASES}
        onClick={add}
      >
        {phases.length === 0 ? "Use phases" : "Add a phase"}
      </Button>
    </Stack>
  );
}

function PhaseCard({
  form,
  phase,
  index,
  rows,
}: {
  form: UseFormReturnType<EditionValues>;
  phase: PhaseValue;
  index: number;
  rows: EditionDetail["rows"];
}) {
  const path = `phases.${index}` as const;
  const setPrice = (rowId: string, patch: Partial<PriceValue>) =>
    form.setFieldValue(`${path}.prices`, {
      ...phase.prices,
      [rowId]: { ...noPrice, ...phase.prices[rowId], ...patch },
    });
  return (
    <Paper withBorder p="md" component="fieldset" m={0} style={{ minWidth: 0 }}>
      <Stack gap="sm">
        <Group justify="space-between" wrap="nowrap">
          <Text fw={600} component="legend" p={0}>
            Phase {index + 1}
          </Text>
          <Button
            size="compact-sm"
            variant="subtle"
            color="red"
            aria-label={`Remove phase ${index + 1}`}
            onClick={() => form.removeListItem("phases", index)}
          >
            Remove
          </Button>
        </Group>
        <Autocomplete
          label="Phase name"
          placeholder="For example Early bird"
          required
          maxLength={60}
          data={NAMES}
          {...form.getInputProps(`${path}.name`)}
        />
        <SimpleGrid cols={{ base: 1, xs: 2 }}>
          <DateField label="Opens" required {...form.getInputProps(`${path}.opensOn`)} />
          <DateField
            label="Closes"
            placeholder="Not known"
            {...form.getInputProps(`${path}.closesOn`)}
          />
        </SimpleGrid>
        {rows.map((row) => (
          <PriceFields
            key={row.id}
            row={row}
            price={phase.prices[row.id] ?? noPrice}
            errorOf={(field) => form.errors[`${path}.prices.${row.id}.${field}`]}
            onChange={(patch) => setPrice(row.id, patch)}
          />
        ))}
        {form.errors[`${path}.prices`] && (
          <Text size="sm" c="red" role="alert">
            {form.errors[`${path}.prices`]}
          </Text>
        )}
      </Stack>
    </Paper>
  );
}

function PriceFields({
  row,
  price,
  errorOf,
  onChange,
}: {
  row: CategoryRow;
  price: PriceValue;
  errorOf: (field: keyof PriceValue) => ReactNode;
  onChange: (patch: Partial<PriceValue>) => void;
}) {
  const field = (name: keyof PriceValue, label: string, placeholder: string) => (
    <NumberInput
      label={label}
      aria-label={`${row.name} ${label}`}
      placeholder={placeholder}
      min={0}
      allowDecimal={false}
      allowNegative={false}
      thousandSeparator=","
      hideControls
      value={price[name]}
      error={errorOf(name)}
      onChange={(value) => onChange({ [name]: value })}
    />
  );
  return (
    <Stack gap={4}>
      <Text size="sm" fw={600} style={{ overflowWrap: "anywhere" }}>
        {row.name}
      </Text>
      <SimpleGrid cols={2} spacing="xs">
        {field("fee", `Price (${row.currency})`, "Not known")}
        {field("quota", "Quota", "No limit stated")}
      </SimpleGrid>
    </Stack>
  );
}

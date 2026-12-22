import {
  ActionIcon,
  Alert,
  Button,
  Group,
  Modal,
  NumberInput,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  TagsInput,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { TimeInput } from "@mantine/dates";
import { useForm } from "@mantine/form";
import { useMediaQuery } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { type CategoryRow, DISCIPLINES, type EditionDetail, phaseFees } from "@runify/validation";
import { IconArrowDown, IconArrowUp, IconTrash } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import dayjs from "dayjs";
import { api, RequestError, unwrap } from "@/lib/api";
import { formatFee } from "@/lib/format";
import {
  CATEGORY_FIELD_NAMES,
  categoryPayload,
  categoryToValues,
  emptyCategory,
  MULTISPORT,
  newLeg,
  validateCategory,
} from "./category-values";
import { TRIATHLON_PRESETS, unitFor } from "./distance";
import { DateField } from "./edit/date-field";
import type { EditionEditor } from "./edit/use-edition-editor";
import { changedFields, renameFields } from "./field-errors";
import { LinksEditor } from "./links-editor";

const BENEFIT_SUGGESTIONS = [
  "Race jersey",
  "Finisher medal",
  "Finisher tee",
  "Bib number",
  "Timing chip",
  "Refreshments",
  "Insurance",
  "E-certificate",
  "Photo",
];

const DISCIPLINE_OPTIONS = DISCIPLINES.map((value) => ({
  value,
  label: value === "swim" ? "Swim" : value === "bike" ? "Bike" : "Run",
}));

/** Each day of a race over several days, to pick one for a distance. */
function raceDays({ startDate, endDate }: EditionDetail) {
  if (!startDate || !endDate || endDate <= startDate) return [];
  const count = Math.min(dayjs(endDate).diff(dayjs(startDate), "day") + 1, 31);
  return Array.from({ length: count }, (_, i) => {
    const day = dayjs(startDate).add(i, "day");
    return { value: day.format("YYYY-MM-DD"), label: day.format("dddd D MMMM") };
  });
}

interface Props {
  edition: EditionDetail;
  /** The category being edited, or null to add one. */
  row: CategoryRow | null;
  apply: EditionEditor["apply"];
  onClose: () => void;
}

export function CategoryModal({ edition, row, apply, onClose }: Props) {
  const narrow = useMediaQuery("(max-width: 48em)");
  const multisport = MULTISPORT.includes(edition.sport);
  const days = raceDays(edition);
  const baseline = row
    ? categoryToValues(row, edition.sport)
    : { ...emptyCategory(), layout: multisport ? ("legs" as const) : ("single" as const) };
  const form = useForm({
    initialValues: baseline,
    validate: (values) => validateCategory(values, edition.sport, edition),
  });

  const save = useMutation({
    mutationFn: (values: typeof form.values) => {
      const { payload } = categoryPayload(values, edition.sport);
      const base = categoryPayload(baseline, edition.sport).payload;
      return apply(() =>
        unwrap(
          row
            ? api.race.admin.rows({ id: row.id }).patch(changedFields(payload, base))
            : api.race.admin.editions({ id: edition.id }).rows.post(payload),
        ),
      );
    },
    onSuccess: () => {
      notifications.show({ message: row ? "Distance saved" : "Distance added" });
      onClose();
    },
    onError: (error) => {
      if (error instanceof RequestError)
        form.setErrors(renameFields(error.fields, CATEGORY_FIELD_NAMES));
    },
  });

  const { layout, legs } = form.values;
  const fromPhases = row && phaseFees(edition.phases, row.id);
  const applyPreset = (preset: (typeof TRIATHLON_PRESETS)[number]) => {
    form.setValues({
      layout: "legs",
      legs: [newLeg("swim", preset.swim), newLeg("bike", preset.bike), newLeg("run", preset.run)],
      name: form.values.name.trim() ? form.values.name : preset.name,
    });
    form.clearFieldError("legs");
  };
  const move = (from: number, to: number) => form.reorderListItem("legs", { from, to });

  return (
    <Modal
      opened
      onClose={onClose}
      title={row ? `Edit ${row.name}` : "Add a distance"}
      // A slip of the finger must not throw away what was typed.
      closeOnClickOutside={!form.isDirty()}
      closeOnEscape={!form.isDirty()}
      size="lg"
      fullScreen={narrow}
    >
      <form onSubmit={form.onSubmit((values) => save.mutate(values))} noValidate>
        <Stack gap="md">
          {save.error && (
            <Alert color="red" role="alert">
              {save.error.message}
            </Alert>
          )}
          {row?.publishStatus === "published" && (
            <Alert variant="light" color="gray">
              This distance is published. Runners who saved it will be told about changes.
            </Alert>
          )}
          <TextInput
            label="Name"
            description="For example Half Marathon or Sprint"
            required
            maxLength={80}
            {...form.getInputProps("name")}
          />

          {multisport && (
            <SegmentedControl
              aria-label="Distance type"
              value={layout}
              onChange={(value) =>
                form.setFieldValue("layout", value === "legs" ? "legs" : "single")
              }
              data={[
                { value: "single", label: "One distance" },
                { value: "legs", label: "Legs" },
              ]}
            />
          )}
          {layout === "single" ? (
            <TextInput
              label={edition.sport === "swimming" ? "Distance (m)" : "Distance (km)"}
              description={
                edition.sport === "swimming"
                  ? "Whole metres, for example 1500"
                  : "For example 42.195"
              }
              inputMode="decimal"
              maw={220}
              {...form.getInputProps("distance")}
            />
          ) : (
            <Stack gap="xs" component="fieldset" p={0} m={0} style={{ border: 0, minWidth: 0 }}>
              <Text component="legend" fw={500} size="sm" p={0}>
                Legs, in race order
              </Text>
              {edition.sport === "triathlon" && (
                <Group gap="xs">
                  <Text size="sm" c="dimmed">
                    Fill in
                  </Text>
                  {TRIATHLON_PRESETS.map((preset) => (
                    <Button
                      key={preset.name}
                      size="compact-xs"
                      variant="default"
                      onClick={() => applyPreset(preset)}
                    >
                      {preset.name}
                    </Button>
                  ))}
                </Group>
              )}
              {form.errors.legs && (
                <Text size="sm" c="red" role="alert">
                  {form.errors.legs}
                </Text>
              )}
              {legs.map((leg, index) => (
                <Group key={leg.id} gap={6} wrap="nowrap" align="flex-start">
                  <Select
                    aria-label={`Leg ${index + 1} discipline`}
                    data={DISCIPLINE_OPTIONS}
                    allowDeselect={false}
                    w={96}
                    style={{ flexShrink: 0 }}
                    {...form.getInputProps(`legs.${index}.discipline`)}
                  />
                  <TextInput
                    aria-label={`Leg ${index + 1} distance in ${unitFor(leg.discipline)}`}
                    inputMode="decimal"
                    rightSection={
                      <Text size="xs" c="dimmed" pr={6}>
                        {unitFor(leg.discipline)}
                      </Text>
                    }
                    rightSectionWidth={34}
                    style={{ flex: 1, minWidth: 0 }}
                    {...form.getInputProps(`legs.${index}.distance`)}
                  />
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    size="lg"
                    aria-label={`Move leg ${index + 1} up`}
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                  >
                    <IconArrowUp size={16} />
                  </ActionIcon>
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    size="lg"
                    aria-label={`Move leg ${index + 1} down`}
                    disabled={index === legs.length - 1}
                    onClick={() => move(index, index + 1)}
                  >
                    <IconArrowDown size={16} />
                  </ActionIcon>
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    size="lg"
                    aria-label={`Remove leg ${index + 1}`}
                    onClick={() => form.removeListItem("legs", index)}
                  >
                    <IconTrash size={16} />
                  </ActionIcon>
                </Group>
              ))}
              <Button
                variant="default"
                size="xs"
                w="fit-content"
                disabled={legs.length >= 10}
                onClick={() => {
                  form.insertListItem("legs", newLeg("run"));
                  form.clearFieldError("legs");
                }}
              >
                Add a leg
              </Button>
            </Stack>
          )}

          {row && fromPhases && (
            <Text size="sm">
              Fee: {formatFee({ ...fromPhases, currency: row.currency })}. It follows from the
              registration phases.
            </Text>
          )}
          <SimpleGrid cols={{ base: 1, xs: 3 }}>
            <NumberInput
              display={fromPhases ? "none" : undefined}
              label="Lowest fee"
              min={0}
              allowDecimal={false}
              allowNegative={false}
              thousandSeparator=","
              {...form.getInputProps("feeMin")}
            />
            <NumberInput
              display={fromPhases ? "none" : undefined}
              label="Highest fee"
              min={0}
              allowDecimal={false}
              allowNegative={false}
              thousandSeparator=","
              {...form.getInputProps("feeMax")}
            />
            <TextInput
              label="Currency"
              description="Three letters"
              maxLength={3}
              {...form.getInputProps("currency")}
            />
          </SimpleGrid>

          {days.length > 1 && (
            <Select
              label="Race day"
              description="The race takes more days. Pick the day this distance is run."
              inputWrapperOrder={["label", "input", "description", "error"]}
              placeholder="Every day of the race"
              clearable
              data={days}
              {...form.getInputProps("raceDate")}
            />
          )}
          <SimpleGrid cols={{ base: 1, xs: 2 }}>
            <TimeInput label="Start time" {...form.getInputProps("startTime")} />
            <Group gap="xs" align="flex-start" wrap="nowrap">
              <NumberInput
                label="Cut-off hours"
                min={0}
                max={336}
                allowDecimal={false}
                allowNegative={false}
                style={{ flex: 1 }}
                {...form.getInputProps("cutoffHours")}
              />
              <NumberInput
                label="Minutes"
                min={0}
                max={59}
                allowDecimal={false}
                allowNegative={false}
                style={{ flex: 1 }}
                {...form.getInputProps("cutoffMinutes")}
              />
            </Group>
          </SimpleGrid>

          <SimpleGrid cols={{ base: 1, xs: 2 }}>
            <DateField
              label="Race pack from"
              description="Only when it differs from the race's own days"
              inputWrapperOrder={["label", "input", "description", "error"]}
              {...form.getInputProps("racePackStartsOn")}
            />
            <DateField label="Race pack until" {...form.getInputProps("racePackEndsOn")} />
          </SimpleGrid>

          <Textarea
            label="Description"
            autosize
            minRows={2}
            maxRows={8}
            maxLength={5000}
            {...form.getInputProps("description")}
          />
          <TagsInput
            label="Benefits"
            description="What the entry fee includes. Press Enter after each one."
            placeholder="Add a benefit"
            data={BENEFIT_SUGGESTIONS}
            maxTags={20}
            maxLength={60}
            clearable
            {...form.getInputProps("benefits")}
          />
          <LinksEditor
            links={form.values.links}
            errors={form.errors}
            onChange={(links) => form.setFieldValue("links", links)}
            description="Optional when the race has links of its own. A published distance needs a link on itself or its race."
          />

          <Group justify="flex-end">
            <Button variant="default" onClick={onClose} disabled={save.isPending}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending}>
              {row ? "Save distance" : "Add distance"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

import { ActionIcon, Button, Group, Select, Stack, Text, TextInput } from "@mantine/core";
import { LINK_KINDS, type RaceLink } from "@runify/validation";
import { IconTrash } from "@tabler/icons-react";
import type { ReactNode } from "react";

const MAX_LINKS = 20;
const KIND_LABELS: Record<RaceLink["kind"], string> = {
  official: "Official site",
  registration: "Registration",
  social: "Social",
  results: "Results",
  other: "Other",
};
const kindOptions = LINK_KINDS.map((kind) => ({ value: kind, label: KIND_LABELS[kind] }));

interface Props {
  links: RaceLink[];
  onChange: (links: RaceLink[]) => void;
  errors: Record<string, ReactNode>;
  /** Path of the list inside the form, for error lookups. */
  path?: string;
  description?: string;
}

export function LinksEditor({ links, onChange, errors, path = "links", description }: Props) {
  const update = (index: number, patch: Partial<RaceLink>) =>
    onChange(links.map((link, i) => (i === index ? { ...link, ...patch } : link)));

  return (
    <Stack gap="xs" component="fieldset" p={0} m={0} style={{ border: 0, minWidth: 0 }}>
      <Text component="legend" fw={500} size="sm" p={0}>
        Links
      </Text>
      {description && (
        <Text size="sm" c="dimmed">
          {description}
        </Text>
      )}
      {errors[path] && (
        <Text size="sm" c="red" role="alert">
          {errors[path]}
        </Text>
      )}
      {links.map((link, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: links have no id and rows are only edited in place
        <Stack key={index} gap={6} pb="xs">
          <Group gap="xs" align="flex-start" wrap="nowrap">
            <Select
              aria-label={`Link ${index + 1} type`}
              data={kindOptions}
              value={link.kind}
              allowDeselect={false}
              w={150}
              style={{ flexShrink: 0 }}
              onChange={(kind) => {
                const next = LINK_KINDS.find((k) => k === kind);
                if (!next) return;
                const wasDefault = link.label === "" || link.label === KIND_LABELS[link.kind];
                update(index, { kind: next, label: wasDefault ? KIND_LABELS[next] : link.label });
              }}
            />
            <TextInput
              aria-label={`Link ${index + 1} label`}
              placeholder="Label"
              value={link.label}
              error={errors[`${path}.${index}.label`]}
              onChange={(e) => update(index, { label: e.currentTarget.value })}
              style={{ flex: 1, minWidth: 0 }}
            />
            <ActionIcon
              variant="subtle"
              color="red"
              size="lg"
              aria-label={`Remove link ${index + 1}`}
              onClick={() => onChange(links.filter((_, i) => i !== index))}
            >
              <IconTrash size={18} />
            </ActionIcon>
          </Group>
          <TextInput
            aria-label={`Link ${index + 1} address`}
            placeholder="https://"
            inputMode="url"
            value={link.url}
            error={errors[`${path}.${index}.url`]}
            onChange={(e) => update(index, { url: e.currentTarget.value })}
          />
        </Stack>
      ))}
      <Button
        variant="default"
        size="xs"
        w="fit-content"
        disabled={links.length >= MAX_LINKS}
        onClick={() =>
          onChange([...links, { kind: "official", label: KIND_LABELS.official, url: "" }])
        }
      >
        Add a link
      </Button>
    </Stack>
  );
}

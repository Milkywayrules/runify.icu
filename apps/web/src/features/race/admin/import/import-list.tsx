import { Anchor, Badge, Checkbox, Group, List, Stack, Text } from "@mantine/core";
import type { ImportCheck, ImportDuplicate } from "@runify/validation";
import Link from "next/link";

const STATE_LABEL = { ready: "Ready", duplicate: "Possible duplicate", wrong: "Wrong" } as const;

function Duplicate({ item }: { item: ImportDuplicate }) {
  const reason = item.reason === "same title" ? "Same title" : "Same source link";
  if (item.id === null)
    return (
      <Text size="sm">
        {reason} as race {(item.fileIndex ?? 0) + 1} in this file
      </Text>
    );
  return (
    <Text size="sm">
      {reason}:{" "}
      <Anchor component={Link} href={`/admin/races/${item.id}`} target="_blank">
        {item.title}
      </Anchor>
      {item.publishStatus ? ` (${item.publishStatus})` : ""}
    </Text>
  );
}

export function ImportList({
  checks,
  chosen,
  onToggle,
}: {
  checks: ImportCheck[];
  chosen: Set<number>;
  onToggle: (index: number, on: boolean) => void;
}) {
  return (
    <Stack gap={0} component="ul" p={0} m={0} style={{ listStyle: "none" }}>
      {checks.map((c) => (
        <Group
          key={c.index}
          component="li"
          wrap="nowrap"
          align="flex-start"
          gap="sm"
          py="sm"
          style={{ borderTop: "1px solid var(--mantine-color-default-border)" }}
        >
          <Checkbox
            aria-label={`Create ${c.title}`}
            checked={chosen.has(c.index)}
            disabled={c.state === "wrong"}
            onChange={(e) => onToggle(c.index, e.currentTarget.checked)}
            mt={2}
          />
          <Stack gap={4} style={{ minWidth: 0, flex: 1 }}>
            <Text fw={600} style={{ overflowWrap: "anywhere" }}>
              {c.title}
            </Text>
            <Group gap={6}>
              <Badge variant="light" tt="none">
                {STATE_LABEL[c.state]}
              </Badge>
              <Text size="sm" c="dimmed">
                {c.categories === 1 ? "1 category" : `${c.categories} categories`}
                {c.phases > 0 && ` · ${c.phases === 1 ? "1 phase" : `${c.phases} phases`}`}
              </Text>
            </Group>
            {c.duplicates.map((d) => (
              <Duplicate key={`${d.id}-${d.fileIndex}-${d.reason}`} item={d} />
            ))}
            {c.problems.length > 0 && (
              <List size="sm" spacing={2} style={{ overflowWrap: "anywhere" }}>
                {c.problems.map((p) => (
                  <List.Item key={`${p.path}-${p.message}`}>
                    {p.path ? <b>{p.path}</b> : null}
                    {p.path ? ": " : ""}
                    {p.message}
                  </List.Item>
                ))}
              </List>
            )}
          </Stack>
        </Group>
      ))}
    </Stack>
  );
}

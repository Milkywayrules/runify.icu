import { Anchor, Group } from "@mantine/core";
import type { RaceLink } from "@runify/validation";
import { IconExternalLink } from "@tabler/icons-react";

/** Outbound links; always a new tab, never passing the referrer. */
export function RaceLinks({ links }: { links: RaceLink[] }) {
  if (links.length === 0) return null;
  return (
    <Group gap="md">
      {links.map((link) => (
        <Anchor
          key={`${link.kind}-${link.url}`}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          size="sm"
        >
          <Group gap={4} wrap="nowrap" component="span">
            {link.label}
            <IconExternalLink size={14} aria-hidden />
          </Group>
        </Anchor>
      ))}
    </Group>
  );
}

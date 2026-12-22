import { Button, Stack, Text, Textarea } from "@mantine/core";
import { MapEmbedUrl } from "@runify/validation";
import { type ReactNode, useState } from "react";
import classes from "./editor.module.css";

interface Props {
  value: string;
  error: ReactNode;
  onChange: (value: string) => void;
}

export function MapField({ value, error, onChange }: Props) {
  const [shown, setShown] = useState<string | null>(null);
  const parsed = MapEmbedUrl.safeParse(value);
  const address = parsed.success ? parsed.data : null;
  return (
    <Stack gap="xs">
      <Textarea
        label="Map"
        description={
          <>
            In Google Maps, find the place and press Share.
            <br />
            Choose Embed a map, then Copy HTML, and paste it here.
          </>
        }
        placeholder="<iframe src=..."
        autosize
        minRows={2}
        maxRows={4}
        maxLength={6_000}
        value={value}
        error={error}
        onChange={(event) => onChange(event.currentTarget.value)}
        // Only the address is kept, so show that and not the whole code.
        onBlur={() => address && address !== value && onChange(address)}
      />
      {address && shown !== address && (
        <Button variant="default" size="xs" w="fit-content" onClick={() => setShown(address)}>
          Show the map
        </Button>
      )}
      {address && shown === address && (
        <>
          <iframe
            className={classes.map}
            src={address}
            title="Map preview"
            referrerPolicy="no-referrer"
            allowFullScreen
          />
          <Text size="sm" c="dimmed">
            Runners see this map when they tap it on the race page.
          </Text>
        </>
      )}
    </Stack>
  );
}

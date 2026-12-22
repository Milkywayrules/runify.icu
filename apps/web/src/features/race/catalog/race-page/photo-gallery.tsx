import { Button, Group, Modal, Text, UnstyledButton } from "@mantine/core";
import type { RacePhoto } from "@runify/validation";
import { useState } from "react";
import classes from "./race-page.module.css";

/** Small pictures; a press opens one large, with its source. */
export function PhotoGallery({ photos, title }: { photos: RacePhoto[]; title: string }) {
  const [at, setAt] = useState(0);
  const [opened, setOpened] = useState(false);
  const photo = photos[at];
  const name = (index: number) => `Photo ${index + 1} of ${photos.length}`;
  return (
    <>
      <ul className={classes.thumbs} aria-label="Photos">
        {photos.map((item, index) => (
          <li key={item.id}>
            <UnstyledButton
              className={classes.thumb}
              aria-label={`Open ${name(index).toLowerCase()}`}
              onClick={() => {
                setAt(index);
                setOpened(true);
              }}
            >
              {/* biome-ignore lint/performance/noImgElement: served by our own server, already sized */}
              <img src={item.url} alt="" loading="lazy" decoding="async" />
            </UnstyledButton>
          </li>
        ))}
      </ul>
      <Modal opened={opened} onClose={() => setOpened(false)} title={name(at)} size="xl" centered>
        {photo && (
          <>
            {/* biome-ignore lint/performance/noImgElement: served by our own server, already sized */}
            <img src={photo.url} alt={`${title}, ${name(at)}`} className={classes.photo} />
            <Group justify="space-between" mt="sm" wrap="nowrap" gap="sm">
              <Text size="sm" c="dimmed" style={{ overflowWrap: "anywhere" }}>
                Source: {photo.source}
              </Text>
              {photos.length > 1 && (
                <Group gap="xs" wrap="nowrap">
                  <Button variant="default" disabled={at === 0} onClick={() => setAt(at - 1)}>
                    Previous
                  </Button>
                  <Button
                    variant="default"
                    disabled={at === photos.length - 1}
                    onClick={() => setAt(at + 1)}
                  >
                    Next
                  </Button>
                </Group>
              )}
            </Group>
          </>
        )}
      </Modal>
    </>
  );
}

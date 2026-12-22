import { Button, CloseButton, Group, Modal, Text } from "@mantine/core";
import { useHotkeys, useWindowEvent } from "@mantine/hooks";
import type { EntryFile } from "@runify/validation";
import { useEffect, useId, useRef } from "react";
import { enterSheet } from "@/components/sheet";
import classes from "./my-stuff.module.css";

export interface Picture extends EntryFile {
  label: string;
}
interface Props {
  pictures: Picture[];
  /** Id of the picture on screen, or null when closed. */
  shown: string | null;
  onShow: (id: string | null) => void;
  onDelete: (picture: Picture) => void;
}

/** One picture on the whole screen. The back button closes it, like a sheet. */
export function PhotoViewer({ pictures, shown, onShow, onDelete }: Props) {
  const id = useId();
  const index = pictures.findIndex((picture) => picture.id === shown);
  const picture = pictures[index];
  const opened = picture !== undefined;
  const close = useRef(() => onShow(null));
  useEffect(() => {
    if (opened) return enterSheet(id, () => close.current());
  }, [opened, id]);

  const content = useRef<HTMLDivElement>(null);
  // Escape in the delete dialog on top is for that dialog only.
  useWindowEvent("keydown", (event) => {
    if (!opened || event.key !== "Escape") return;
    const layer = event.target instanceof Element && event.target.closest('[aria-modal="true"]');
    if (!layer || layer === content.current) onShow(null);
  });

  const step = (by: number) => {
    const next = pictures[index + by];
    if (next) onShow(next.id);
  };
  useHotkeys([
    ["ArrowLeft", () => step(-1), { preventDefault: opened }],
    ["ArrowRight", () => opened && step(1), { preventDefault: opened }],
  ]);

  return (
    <Modal.Root
      opened={opened}
      onClose={() => onShow(null)}
      closeOnEscape={false}
      fullScreen
      zIndex={310}
    >
      <Modal.Content
        ref={content}
        classNames={{ content: classes.viewer }}
        aria-label={picture?.label}
      >
        {picture && (
          <>
            <Group justify="space-between" p="xs" wrap="nowrap">
              <Text fw={600} role="status">
                {picture.label}
              </Text>
              <CloseButton
                size={44}
                iconSize={22}
                aria-label="Close"
                onClick={() => onShow(null)}
              />
            </Group>
            {/* biome-ignore lint/performance/noImgElement: a private file from our own server */}
            <img src={picture.url} alt={picture.label} className={classes.large} />
            <Group justify="space-between" p="xs">
              <Group gap="xs">
                {pictures.length > 1 && (
                  <>
                    <Button variant="default" disabled={index === 0} onClick={() => step(-1)}>
                      Previous
                    </Button>
                    <Button
                      variant="default"
                      disabled={index === pictures.length - 1}
                      onClick={() => step(1)}
                    >
                      Next
                    </Button>
                  </>
                )}
              </Group>
              <Button variant="subtle" color="red" onClick={() => onDelete(picture)}>
                Delete
              </Button>
            </Group>
          </>
        )}
      </Modal.Content>
    </Modal.Root>
  );
}

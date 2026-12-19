import { Drawer } from "@mantine/core";
import { useIsomorphicEffect, useWindowEvent } from "@mantine/hooks";
import { type ReactNode, type RefObject, useEffect, useId, useRef, useState } from "react";
import classes from "./sheet.module.css";
import { enterSheet } from "./sheet-history";

interface Props {
  opened: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Stays in view under the content. A submit button here needs `form="<id of the form>"`. */
  footer?: ReactNode;
}

/** Known before the first paint, so a sheet that opens at once does not change sides. */
function useWide() {
  const [wide, setWide] = useState(false);
  useIsomorphicEffect(() => {
    const query = window.matchMedia("(min-width: 48em)");
    const read = () => setWide(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  return wide;
}

const LAYER = '[aria-modal="true"], [data-mantine-escape-popover]';

/**
 * Escape closes the top layer only. Mantine's own listeners do not know of each other, and one press
 * would close every open sheet and dialog.
 */
function useEscape(opened: boolean, content: RefObject<HTMLElement | null>, onClose: () => void) {
  useWindowEvent(
    "keydown",
    (event) => {
      if (!opened || event.key !== "Escape" || event.isComposing) return;
      const path = event.composedPath().filter((node) => node instanceof Element);
      // An open list in a field closes by itself first.
      if (path[0]?.getAttribute("data-mantine-stop-propagation") === "true") return;
      const layer =
        path.find((node) => node.matches(LAYER)) ?? [...document.querySelectorAll(LAYER)].at(-1);
      if (layer && layer === content.current) onClose();
    },
    { capture: true },
  );
}

export function Sheet({ opened, onClose, title, children, footer }: Props) {
  const id = useId();
  const wide = useWide();
  const content = useRef<HTMLDivElement>(null);
  useEscape(opened, content, onClose);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (opened) return enterSheet(id, () => close.current());
  }, [opened, id]);

  return (
    <Drawer.Root
      opened={opened}
      onClose={onClose}
      position={wide ? "right" : "bottom"}
      closeOnEscape={false}
    >
      <Drawer.Overlay />
      <Drawer.Content
        ref={content}
        className={classes.content}
        data-side={wide ? "right" : "bottom"}
      >
        <Drawer.Header className={classes.header}>
          <Drawer.Title className={classes.title}>{title}</Drawer.Title>
          <Drawer.CloseButton aria-label="Close" size={44} iconSize={22} />
        </Drawer.Header>
        <Drawer.Body className={classes.body}>{children}</Drawer.Body>
        {footer && <div className={classes.footer}>{footer}</div>}
      </Drawer.Content>
    </Drawer.Root>
  );
}

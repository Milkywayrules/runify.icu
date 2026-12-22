import { useReducedMotion } from "@mantine/hooks";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import classes from "./shortcuts.module.css";

interface Props {
  /** `id` is the id of the section on the page, in page order. */
  items: { id: string; label: string }[];
}

export function Shortcuts({ items }: Props) {
  const nav = useRef<HTMLElement>(null);
  /** While a press scrolls the page, the pressed one stays current. */
  const held = useRef(false);
  const still = useReducedMotion();
  const [current, setCurrent] = useState(items[0]?.id);
  const ids = items.map((item) => item.id).join(" ");

  // Not Mantine's use-scroll-spy: it takes the nearest heading, so a long section loses its tab halfway.
  useEffect(() => {
    let rest: ReturnType<typeof setTimeout>;
    const follow = () => {
      clearTimeout(rest);
      rest = setTimeout(() => {
        held.current = false;
      }, 150);
      if (held.current) return;
      const sections = ids
        .split(" ")
        .map((id) => document.getElementById(id))
        .filter((section) => section !== null);
      const { scrollY, innerHeight } = window;
      const line = (nav.current?.getBoundingClientRect().bottom ?? 0) + innerHeight * 0.15;
      const atEnd = scrollY > 0 && scrollY + innerHeight >= document.body.scrollHeight - 4;
      const passed = sections.filter((section) => section.getBoundingClientRect().top <= line);
      const section = atEnd ? sections.at(-1) : (passed.at(-1) ?? sections[0]);
      if (section) setCurrent(section.id);
    };
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", follow);
    return () => {
      clearTimeout(rest);
      window.removeEventListener("scroll", follow);
      window.removeEventListener("resize", follow);
    };
  }, [ids]);

  useEffect(() => {
    const bar = nav.current;
    const link = bar?.querySelector<HTMLElement>(`[data-id="${current}"]`);
    if (!bar || !link) return;
    bar.scrollTo({
      left: link.offsetLeft - (bar.clientWidth - link.offsetWidth) / 2,
      behavior: still ? "instant" : "smooth",
    });
  }, [current, still]);

  function jump(event: MouseEvent, id: string) {
    const section = document.getElementById(id);
    if (!section || !nav.current) return;
    event.preventDefault();
    const distance = section.getBoundingClientRect().top;
    // A hiding header leaves on the way down, and is back, taking its room, on the way up.
    const header = document.querySelector("header");
    const down = distance > nav.current.getBoundingClientRect().bottom;
    const room = header && !(down && "hidingHeader" in header.dataset) ? header.offsetHeight : 0;
    held.current = true;
    setCurrent(id);
    window.scrollBy({
      top: distance - room - nav.current.offsetHeight - 8,
      behavior: still ? "instant" : "smooth",
    });
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  }

  return (
    <nav ref={nav} className={classes.nav} aria-label="On this page">
      {items.map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          data-id={id}
          className={classes.link}
          aria-current={current === id ? "location" : undefined}
          onClick={(event) => jump(event, id)}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}

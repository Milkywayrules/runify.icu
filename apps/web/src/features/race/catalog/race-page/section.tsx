import { Title } from "@mantine/core";
import type { ReactNode } from "react";
import classes from "./race-page.module.css";

/** `aside` holds the layout choice, for a section that has one. */
export function Section({
  id,
  title,
  aside,
  children,
}: {
  id: string;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={classes.section}>
      <div className={classes.sectionHead}>
        <Title order={2} id={`${id}-title`}>
          {title}
        </Title>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Label left, fact right. Rows without a fact are left out. */
export function Facts({ rows }: { rows: [label: ReactNode, fact: ReactNode][] }) {
  const known = rows.filter(([, fact]) => fact);
  if (known.length === 0) return null;
  return (
    <dl className={classes.facts}>
      {known.map(([label, fact], index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list
        <div key={index}>
          <dt>{label}</dt>
          <dd>{fact}</dd>
        </div>
      ))}
    </dl>
  );
}

import { UnstyledButton } from "@mantine/core";
import Link from "next/link";
import type { ReactNode } from "react";
import classes from "./ask-card.module.css";

interface Action {
  label: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
}

interface Props {
  title: string;
  children?: ReactNode;
  /** The first one is the main answer. */
  actions?: Action[];
}

/** A question or warning that needs the runner. One per screen. */
export function AskCard({ title, children, actions = [] }: Props) {
  return (
    <section className={classes.card} aria-label={title}>
      <strong>{title}</strong>
      {children && <div>{children}</div>}
      {actions.length > 0 && (
        <div className={classes.actions}>
          {actions.map(({ label, onClick, href, disabled }) =>
            href ? (
              <Link key={label} href={href} className={classes.action}>
                {label}
              </Link>
            ) : (
              <UnstyledButton
                key={label}
                className={classes.action}
                onClick={onClick}
                disabled={disabled}
              >
                {label}
              </UnstyledButton>
            ),
          )}
        </div>
      )}
    </section>
  );
}

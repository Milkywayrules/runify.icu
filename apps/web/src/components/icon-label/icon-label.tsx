import type { Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import classes from "./icon-label.module.css";

/** An icon in front of words that already say it, to find a row at a glance. */
export function IconLabel({ icon: Icon, children }: { icon: Icon; children: ReactNode }) {
  return (
    <span className={classes.label}>
      <Icon size={18} aria-hidden />
      <span>{children}</span>
    </span>
  );
}

import type { Icon } from "@tabler/icons-react";
import Link from "next/link";
import classes from "./fab.module.css";

interface Props {
  href: string;
  label: string;
  icon: Icon;
  /** Behind the words, for a step forward. */
  iconAfter?: boolean;
  shallow?: boolean;
  /** Over the page on a phone. The same action must have a normal button on a wide screen. */
  floating?: boolean;
}

/** The one main step of a screen, always within reach of a thumb. At most one per screen. */
export function Fab({ href, label, icon: Icon, iconAfter, shallow, floating }: Props) {
  const icon = <Icon size={22} aria-hidden />;
  return (
    <Link href={href} shallow={shallow} className={classes.fab} data-floating={floating}>
      {!iconAfter && icon}
      {label}
      {iconAfter && icon}
    </Link>
  );
}

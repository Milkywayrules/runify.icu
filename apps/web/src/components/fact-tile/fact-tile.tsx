import type { Icon } from "@tabler/icons-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { IconLabel } from "@/components/icon-label";
import classes from "./fact-tile.module.css";

interface Props {
  label: string;
  icon: Icon;
  /** The one strong fact. Longer text is set smaller. */
  value: string;
  detail?: ReactNode;
  href?: string;
}

export function FactTile({ label, icon, value, detail, href }: Props) {
  const content = (
    <>
      <span className={classes.label}>
        <IconLabel icon={icon}>{label}</IconLabel>
      </span>
      <span>
        <strong className={classes.value} data-long={value.length > 12 || undefined}>
          {value}
        </strong>
        {detail}
      </span>
    </>
  );
  return href ? (
    <Link href={href} className={classes.tile}>
      {content}
    </Link>
  ) : (
    <div className={classes.tile}>{content}</div>
  );
}

/** Two tiles per row. */
export function FactTiles({ children }: { children: ReactNode }) {
  return <div className={classes.tiles}>{children}</div>;
}

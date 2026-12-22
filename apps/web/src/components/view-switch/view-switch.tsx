import { SegmentedControl, VisuallyHidden } from "@mantine/core";
import { useLocalStorage } from "@mantine/hooks";
import type { Icon } from "@tabler/icons-react";
import classes from "./view-switch.module.css";

/**
 * A remembered choice. The server and the first paint use `fallback`; the stored one follows after
 * mounting.
 */
export function useView<T extends string>(key: string, values: readonly T[], fallback: T) {
  const [stored, setView] = useLocalStorage<T>({ key, defaultValue: fallback });
  return [values.includes(stored) ? stored : fallback, setView] as const;
}

interface Props<T extends string> {
  /** What is being chosen: "Layout of the dates". */
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; icon: Icon }[];
  /** Icons alone, for a place next to a section title. The labels are still read out. */
  iconsOnly?: boolean;
}

export function ViewSwitch<T extends string>(props: Props<T>) {
  const { label, value, onChange, options, iconsOnly } = props;
  return (
    <SegmentedControl<T>
      aria-label={label}
      value={value}
      onChange={onChange}
      fullWidth={!iconsOnly}
      className={classes.root}
      data={options.map((option) => ({
        value: option.value,
        label: (
          <span className={classes.option} title={iconsOnly ? option.label : undefined}>
            <option.icon size={20} aria-hidden />
            {iconsOnly ? <VisuallyHidden>{option.label}</VisuallyHidden> : option.label}
          </span>
        ),
      }))}
    />
  );
}

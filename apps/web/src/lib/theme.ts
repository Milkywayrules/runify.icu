import { Button, createTheme, type MantineColorsTuple, SegmentedControl } from "@mantine/core";

/** Course: the blue line painted on a marathon road. Primary actions and current selection. */
const course: MantineColorsTuple = [
  "#eaf1ff",
  "#d3e0ff",
  "#a5beff",
  "#759aff",
  "#4d7cfb",
  "#3468f5",
  "#2259ee",
  "#1449d6",
  "#0c3fbd",
  "#0733a0",
];
/** Flare: reserved for time pressure and change (countdowns, closing dates, clashes). */
const flare: MantineColorsTuple = [
  "#fff0e6",
  "#ffe0cf",
  "#fcbf9f",
  "#f99c6b",
  "#f67e3f",
  "#f56b23",
  "#f56013",
  "#da5006",
  "#c34600",
  "#aa3a00",
];
/** Road greys for dark mode: text at 0, page at 8. */
const dark: MantineColorsTuple = [
  "#d5dbe5",
  "#b3bccb",
  "#96a1b3",
  "#5d687b",
  "#364152",
  "#2a3342",
  "#181e27",
  "#131820",
  "#0f1319",
  "#0a0d12",
];

export const theme = createTheme({
  primaryColor: "course",
  primaryShade: { light: 7, dark: 6 },
  colors: { course, flare, dark },
  fontFamily: "'Sofia Sans Variable', system-ui, sans-serif",
  headings: {
    fontFamily: "'Sofia Sans Condensed Variable', 'Sofia Sans Variable', system-ui, sans-serif",
    fontWeight: "800",
    sizes: {
      h1: { fontSize: "2.5rem", lineHeight: "1.05" },
      h2: { fontSize: "2rem", lineHeight: "1.1" },
      h3: { fontSize: "1.5rem", lineHeight: "1.15" },
      h4: { fontSize: "1.25rem", lineHeight: "1.2" },
    },
  },
  fontSizes: { xs: "0.8125rem", sm: "0.9375rem", md: "1rem", lg: "1.125rem", xl: "1.25rem" },
  defaultRadius: "md",
  cursorType: "pointer",
  respectReducedMotion: true,
  components: {
    Button: Button.extend({ styles: { label: { fontWeight: 700 } } }),
    SegmentedControl: SegmentedControl.extend({ defaultProps: { radius: "md" } }),
  },
});

/** Orange text that stays readable on both grounds. */
export const FLARE_TEXT = "light-dark(var(--mantine-color-flare-8), var(--mantine-color-flare-4))";

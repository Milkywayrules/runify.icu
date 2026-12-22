import {
  Badge,
  Button,
  Card,
  createTheme,
  Drawer,
  type MantineColorsTuple,
  Modal,
  SegmentedControl,
} from "@mantine/core";

/** Values and rules: DESIGN.md. The CSS variables for our own components are in styles/globals.css. */

/** Actions, the current selection and progress. */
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
/** Amber, around `ask` and `now`: closing dates, clashes and other things that need the runner. */
const flare: MantineColorsTuple = [
  "#fff7e5",
  "#fff0cf",
  "#ffe3ae",
  "#ffd78f",
  "#ffc65c",
  "#ffb938",
  "#a86c00",
  "#966100",
  "#8a5a00",
  "#6b4500",
];
/** Dark mode: text at 0, surface at 6, page at 8. */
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

const sheetTitle = { title: { fontSize: "1.25rem", fontWeight: 700, lineHeight: 1.2 } };

export const theme = createTheme({
  primaryColor: "course",
  primaryShade: { light: 7, dark: 6 },
  colors: { course, flare, dark },
  fontFamily: "'Figtree Variable', system-ui, sans-serif",
  headings: {
    fontWeight: "700",
    sizes: {
      h1: { fontSize: "1.625rem", lineHeight: "1.12" },
      h2: { fontSize: "1.25rem", lineHeight: "1.2" },
      h3: { fontSize: "1.125rem", lineHeight: "1.25" },
      h4: { fontSize: "1rem", lineHeight: "1.3" },
    },
  },
  fontSizes: { xs: "0.8125rem", sm: "0.9375rem", md: "1rem", lg: "1.125rem", xl: "1.25rem" },
  lineHeights: { xs: "1.4", sm: "1.42", md: "1.42", lg: "1.42", xl: "1.42" },
  radius: { md: "10px", lg: "14px" },
  defaultRadius: "md",
  cursorType: "pointer",
  respectReducedMotion: true,
  components: {
    Badge: Badge.extend({
      defaultProps: { radius: "sm" },
      vars: () => ({ root: { "--badge-fz": "0.8125rem", "--badge-height": "1.5rem" } }),
      styles: { root: { textTransform: "none", letterSpacing: 0 } },
    }),
    Button: Button.extend({ styles: { label: { fontWeight: 700 } } }),
    Card: Card.extend({ defaultProps: { radius: "lg", padding: 15 } }),
    Drawer: Drawer.extend({ styles: sheetTitle }),
    Modal: Modal.extend({ defaultProps: { radius: "lg" }, styles: sheetTitle }),
    SegmentedControl: SegmentedControl.extend({
      defaultProps: { color: "course", withItemsBorders: false },
      styles: {
        root: { background: "var(--surface)", border: "1px solid var(--line)" },
        label: { fontWeight: 600 },
      },
    }),
  },
});

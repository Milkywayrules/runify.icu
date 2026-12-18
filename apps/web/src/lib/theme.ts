import { createTheme, type MantineColorsTuple } from "@mantine/core";

/** Pine: the one brand colour. */
const pine: MantineColorsTuple = [
  "#eaf6f1",
  "#d3eae1",
  "#a6d5c3",
  "#75bfa3",
  "#4dac88",
  "#34a077",
  "#249a6e",
  "#13865d",
  "#0b6b4f",
  "#00563c",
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

export const theme = createTheme({
  primaryColor: "pine",
  primaryShade: { light: 8, dark: 6 },
  colors: { pine, flare },
  fontFamily: "'Archivo Variable', system-ui, sans-serif",
  headings: { fontFamily: "'Archivo Variable', system-ui, sans-serif", fontWeight: "750" },
  defaultRadius: "md",
  cursorType: "pointer",
  respectReducedMotion: true,
});

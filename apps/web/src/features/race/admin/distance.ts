import type { Leg } from "@runify/validation";

export type Unit = "m" | "km";
export const unitFor = (discipline: Leg["discipline"]): Unit =>
  discipline === "swim" ? "m" : "km";

/** Whole metres, null when empty, undefined when the text is not a usable distance. Integer maths only. */
export function parseDistance(text: string, unit: Unit): number | null | undefined {
  const value = text.trim().replace(",", ".");
  if (value === "") return null;
  const match =
    unit === "m" ? /^(\d{1,7})$/.exec(value) : /^(\d{1,4})(?:\.(\d{1,3}))?$/.exec(value);
  if (!match) return undefined;
  const whole = Number(match[1]);
  const metres = unit === "m" ? whole : whole * 1000 + Number((match[2] ?? "").padEnd(3, "0"));
  return metres > 0 ? metres : undefined;
}

export function distanceText(metres: number, unit: Unit) {
  if (unit === "m") return String(metres);
  const rest = String(metres % 1000)
    .padStart(3, "0")
    .replace(/0+$/, "");
  const whole = Math.floor(metres / 1000);
  return rest ? `${whole}.${rest}` : String(whole);
}

export const distanceProblem = (unit: Unit) =>
  unit === "m" ? "Whole metres, for example 750" : "Kilometres, for example 42.195";

export const TRIATHLON_PRESETS: { name: string; swim: number; bike: number; run: number }[] = [
  { name: "Super sprint", swim: 400, bike: 10_000, run: 2_500 },
  { name: "Sprint", swim: 750, bike: 20_000, run: 5_000 },
  { name: "Olympic", swim: 1_500, bike: 40_000, run: 10_000 },
  { name: "Half", swim: 1_900, bike: 90_000, run: 21_100 },
  { name: "Full", swim: 3_800, bike: 180_000, run: 42_200 },
];

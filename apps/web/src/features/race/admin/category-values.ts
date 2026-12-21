import {
  type CategoryRow,
  CreateCategoryRow,
  categoryRowProblems,
  type Leg,
  type RaceLink,
  type Sport,
} from "@runify/validation";
import type { z } from "zod";
import { distanceProblem, distanceText, parseDistance, unitFor } from "./distance";
import { fieldErrors, renameFields } from "./field-errors";

export const MULTISPORT: Sport[] = ["triathlon", "duathlon", "aquathlon"];

export interface LegValue {
  id: string;
  discipline: Leg["discipline"];
  distance: string;
}
export interface CategoryValues {
  name: string;
  layout: "single" | "legs";
  distance: string;
  legs: LegValue[];
  feeMin: number | string;
  feeMax: number | string;
  currency: string;
  raceDate: string | null;
  startTime: string;
  cutoffHours: number | string;
  cutoffMinutes: number | string;
  description: string;
  benefits: string[];
  links: RaceLink[];
  racePackStartsOn: string | null;
  racePackEndsOn: string | null;
}
export type CategoryPayload = z.input<typeof CreateCategoryRow>;

/** Contract field names to the form's names. */
export const CATEGORY_FIELD_NAMES = {
  distanceMeters: "distance",
  cutoffMinutes: "cutoffHours",
};

export const newLeg = (discipline: Leg["discipline"], metres?: number): LegValue => ({
  id: crypto.randomUUID(),
  discipline,
  distance: metres ? distanceText(metres, unitFor(discipline)) : "",
});

const singleUnit = (sport: Sport) => unitFor(sport === "swimming" ? "swim" : "run");

export const emptyCategory = (): CategoryValues => ({
  name: "",
  layout: "single",
  distance: "",
  legs: [],
  feeMin: "",
  feeMax: "",
  currency: "IDR",
  raceDate: null,
  startTime: "",
  cutoffHours: "",
  cutoffMinutes: "",
  description: "",
  benefits: [],
  links: [],
  racePackStartsOn: null,
  racePackEndsOn: null,
});

export const categoryToValues = (row: CategoryRow, sport: Sport): CategoryValues => ({
  name: row.name,
  layout: row.legs.length > 0 ? "legs" : "single",
  distance:
    row.legs.length === 0 && row.distanceMeters
      ? distanceText(row.distanceMeters, singleUnit(sport))
      : "",
  legs: row.legs.map((leg) => newLeg(leg.discipline, leg.distanceMeters)),
  feeMin: row.feeMin ?? "",
  feeMax: row.feeMax ?? "",
  currency: row.currency,
  raceDate: row.raceDate,
  startTime: row.startTime ?? "",
  cutoffHours: row.cutoffMinutes ? Math.floor(row.cutoffMinutes / 60) : "",
  cutoffMinutes: row.cutoffMinutes ? row.cutoffMinutes % 60 : "",
  description: row.description ?? "",
  benefits: row.benefits,
  links: row.links,
  racePackStartsOn: row.racePackStartsOn,
  racePackEndsOn: row.racePackEndsOn,
});

const amount = (value: number | string) => (value === "" ? null : Number(value));

/** The contract payload plus the problems the form can already see. */
export function categoryPayload(
  v: CategoryValues,
  sport: Sport,
): { payload: CategoryPayload; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const legs: Leg[] = [];
  let distanceMeters: number | null = null;

  if (v.layout === "single") {
    const unit = singleUnit(sport);
    const parsed = parseDistance(v.distance, unit);
    if (parsed === undefined) errors.distance = distanceProblem(unit);
    else distanceMeters = parsed;
  } else {
    if (v.legs.length === 0) errors.legs = "Add at least one leg, or switch to one distance";
    v.legs.forEach((leg, index) => {
      const parsed = parseDistance(leg.distance, unitFor(leg.discipline));
      if (parsed === null || parsed === undefined)
        errors[`legs.${index}.distance`] = distanceProblem(unitFor(leg.discipline));
      else legs.push({ discipline: leg.discipline, distanceMeters: parsed });
    });
    distanceMeters = legs.reduce((total, leg) => total + leg.distanceMeters, 0) || null;
  }

  const hasCutoff = v.cutoffHours !== "" || v.cutoffMinutes !== "";
  const payload: CategoryPayload = {
    name: v.name.trim(),
    distanceMeters,
    legs,
    feeMin: amount(v.feeMin),
    feeMax: amount(v.feeMax),
    currency: v.currency.trim().toUpperCase(),
    raceDate: v.raceDate || null,
    startTime: v.startTime || null,
    cutoffMinutes: hasCutoff
      ? Number(v.cutoffHours || 0) * 60 + Number(v.cutoffMinutes || 0)
      : null,
    description: v.description.trim() || null,
    benefits: v.benefits.map((benefit) => benefit.trim()).filter(Boolean),
    links: v.links.map((link) => ({ ...link, label: link.label.trim(), url: link.url.trim() })),
    racePackStartsOn: v.racePackStartsOn || null,
    racePackEndsOn: v.racePackEndsOn || null,
  };
  return { payload, errors };
}

export function validateCategory(
  v: CategoryValues,
  sport: Sport,
  race?: { startDate: string | null; endDate: string | null },
): Record<string, string> {
  const { payload, errors } = categoryPayload(v, sport);
  const parsed = CreateCategoryRow.safeParse(payload);
  const problems = categoryRowProblems(
    {
      feeMin: payload.feeMin ?? null,
      feeMax: payload.feeMax ?? null,
      raceDate: payload.raceDate,
      racePackStartsOn: payload.racePackStartsOn,
      racePackEndsOn: payload.racePackEndsOn,
    },
    race,
  );
  const found = parsed.success ? {} : renameFields(fieldErrors(parsed.error), CATEGORY_FIELD_NAMES);
  for (const key of Object.keys(found))
    if (key.startsWith("benefits.")) {
      found.benefits ??= found[key] as string;
      delete found[key];
    }
  return {
    ...problems,
    ...found,
    ...errors,
  };
}

import type { Edition } from "@runify/validation";
import { changedFields } from "../field-errors";
import {
  type EditionPayload,
  type EditionValues,
  editionPayload,
  editionToValues,
  payloadProblems,
  validateEdition,
} from "./edition-values";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export const payloadOf = (edition: Edition) => editionPayload(editionToValues(edition));

/** Everything that differs from what is saved. */
export const allChanges = (values: EditionValues, saved: Edition) =>
  changedFields(editionPayload(values), payloadOf(saved));

const RACE_DAYS: (keyof EditionPayload)[] = ["startDate", "endDate"];
/** Fields that are only right or wrong together. */
const TOGETHER: (keyof EditionPayload)[][] = [
  ["racePackStartsOn", "racePackEndsOn"],
  ["registrationOpensOn", "registrationClosesOn"],
  RACE_DAYS,
  ["phases"],
];

/** The changes a draft can save now; what is incomplete or wrong stays behind in the form. */
export function validChanges(values: EditionValues, saved: Edition): Partial<EditionPayload> {
  const base = payloadOf(saved);
  const next = editionPayload(values);
  const problems = Object.keys(validateEdition(values));
  const wrong = new Set(problems.map((path) => path.split(".")[0]));

  // One unfinished row must not hold back the others: it keeps its saved version, or waits.
  next.phases = next.phases.flatMap((phase, i) => {
    if (!problems.some((path) => path.startsWith(`phases.${i}.`))) return phase;
    return base.phases.find((old) => old.id === phase.id) ?? [];
  });
  wrong.delete("phases");
  if (problems.every((path) => !path.startsWith("links") || isEmptyLink(values, path))) {
    next.links = next.links.filter((link) => link.url !== "");
    wrong.delete("links");
  }

  const changes = changedFields(next, base);
  for (const key of Object.keys(changes) as (keyof EditionPayload)[])
    if (wrong.has(key)) delete changes[key];

  // A field can be fine in the form and still clash with the saved value of one left behind.
  for (;;) {
    const clashes = Object.keys(payloadProblems({ ...base, ...changes }));
    if (clashes.length === 0) return changes;
    const clashing = (group: string[]) =>
      clashes.some((path) => group.includes(path.split(".")[0] as string));
    // Race pack dates can clash with the race day, also when only the race day changed.
    const drop = [...TOGETHER.filter(clashing), RACE_DAYS].find((group) =>
      group.some((key) => key in changes),
    );
    if (!drop) return changes;
    for (const key of drop) delete changes[key];
  }
}

const isEmptyLink = (values: EditionValues, path: string) =>
  path.startsWith("links.") && values.links[Number(path.split(".")[1])]?.url.trim() === "";

/** Problem fields that hold something typed, so leaving would lose it. */
export const heldBack = (values: EditionValues) =>
  Object.keys(validateEdition(values)).filter((path) => {
    if (isEmptyLink(values, path)) return false;
    const phase = /^phases\.(\d+)\./.exec(path);
    if (!phase) return true;
    const { name, opensOn, closesOn, prices } = values.phases[Number(phase[1])] ?? {};
    return Boolean(name?.trim() || opensOn || closesOn || Object.keys(prices ?? {}).length);
  });

/**
 * Takes over what the server has, field by field, but only where the form still shows what the
 * server knew (`base`). Whatever was typed since then stays.
 */
export function adoptSaved(
  values: EditionValues,
  base: EditionPayload,
  next: Edition,
): EditionValues {
  const mine = editionPayload(values);
  const theirs = editionToValues(next);
  const theirPayload = editionPayload(theirs);
  const out = { ...values };
  const take = <K extends keyof EditionValues>(key: K) => {
    out[key] = theirs[key];
  };
  for (const key of Object.keys(mine) as (keyof EditionPayload)[]) {
    if (!same(mine[key], base[key]) || same(mine[key], theirPayload[key])) continue;
    take(key);
    if ((key === "startDate" || key === "expectedMonth") && theirs[key]) take("dateMode");
  }
  if (next.phases.length > 0) {
    take("registrationOpensOn");
    take("registrationClosesOn");
  }
  if (next.startDate && mine.startDate) take("expectedMonth");
  return same(out, values) ? values : out;
}

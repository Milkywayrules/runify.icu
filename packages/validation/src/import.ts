import { z } from "zod";
import {
  CategoryRowFields,
  categoryRowProblems,
  EditionFields,
  editionProblems,
  Phase,
  PhasePrice,
  type PublishStatus,
} from "./catalog";
import { CalendarDate, HttpUrl, RaceLink } from "./common";

export const MAX_IMPORT_RACES = 200;
export const MAX_IMPORT_CATEGORIES = 30;

/** Unknown fields are refused, so a misspelled field is noticed instead of dropped. */
const ImportLink = z.strictObject(RaceLink.shape);
const links = z.array(ImportLink).max(20);

export const ImportCategory = z
  .strictObject({ ...CategoryRowFields.shape, links })
  .partial()
  .required({ name: true });
export type ImportCategory = z.infer<typeof ImportCategory>;

/** A price names its category; the id only exists once the category does. */
export const ImportPrice = z.strictObject({
  category: CategoryRowFields.shape.name,
  fee: PhasePrice.shape.fee.optional(),
  quota: PhasePrice.shape.quota.optional(),
});
export const ImportPhase = z.strictObject({
  name: Phase.shape.name,
  opensOn: CalendarDate,
  closesOn: CalendarDate.nullish(),
  prices: z.array(ImportPrice).max(60).optional(),
});
export type ImportPhase = z.infer<typeof ImportPhase>;

const { banner: _banner, phases: _phases, ...editionShape } = EditionFields.shape;

export const ImportRace = z
  .strictObject({
    ...editionShape,
    sourceUrl: HttpUrl,
    links,
    phases: z.array(ImportPhase).max(12),
    categories: z
      .array(ImportCategory)
      .max(MAX_IMPORT_CATEGORIES)
      .superRefine((rows, ctx) => {
        const seen = new Set<string>();
        rows.forEach((row, i) => {
          const name = row.name.toLowerCase();
          if (seen.has(name))
            ctx.addIssue({
              code: "custom",
              path: [i, "name"],
              message: "Two categories have this name",
            });
          seen.add(name);
        });
      }),
  })
  .partial()
  .required({ title: true, sport: true, sourceUrl: true });
export type ImportRace = z.infer<typeof ImportRace>;

/** The file as the schema documents it. */
export const ImportFile = z.strictObject({
  $schema: z.string().optional(),
  races: z.array(ImportRace).min(1).max(MAX_IMPORT_RACES),
});

/** The outer shape only: each race is checked on its own, so one wrong race blocks nobody. */
export const ImportEnvelope = z.strictObject({
  $schema: z.string().optional(),
  races: z
    .array(z.unknown())
    .min(1, "The file has no races")
    .max(MAX_IMPORT_RACES, `At most ${MAX_IMPORT_RACES} races in one file`),
});
export const ImportCheckBody = ImportEnvelope;
export const ImportCreateBody = ImportEnvelope.extend({
  /** Positions in `races` of the races to create. */
  chosen: z
    .array(
      z
        .number()
        .int()
        .min(0)
        .max(MAX_IMPORT_RACES - 1),
    )
    .min(1),
});
export type ImportCreateBody = z.infer<typeof ImportCreateBody>;

export interface ImportProblem {
  path: string;
  message: string;
}
export interface ImportDuplicate {
  /** Null when the other race is earlier in the same file. */
  id: string | null;
  title: string;
  startDate: string | null;
  publishStatus: PublishStatus | null;
  fileIndex: number | null;
  reason: "same title" | "same source";
}
export interface ImportCheck {
  index: number;
  title: string;
  state: "ready" | "duplicate" | "wrong";
  problems: ImportProblem[];
  duplicates: ImportDuplicate[];
  categories: number;
  phases: number;
}
export interface ImportResult {
  created: { id: string; title: string }[];
}

const dotted = (path: PropertyKey[]) => path.map(String).join(".");

/** Every way one race is wrong, each with a path a person can find, like `categories.1.feeMax`. */
export function importProblems(raw: unknown): {
  race: ImportRace | null;
  problems: ImportProblem[];
} {
  const parsed = ImportRace.safeParse(raw);
  if (!parsed.success) {
    const problems = parsed.error.issues.flatMap((issue) =>
      issue.code === "unrecognized_keys"
        ? issue.keys.map((key) => ({
            path: dotted([...issue.path, key]),
            message: "Unknown field",
          }))
        : [{ path: dotted(issue.path), message: issue.message }],
    );
    return { race: null, problems };
  }
  const race = parsed.data;
  const found: Record<string, string> = {};
  const rows = race.categories ?? [];
  const phases = race.phases ?? [];
  Object.assign(
    found,
    editionProblems({
      startDate: race.startDate ?? null,
      endDate: race.endDate ?? null,
      registrationOpensOn: race.registrationOpensOn ?? null,
      registrationClosesOn: race.registrationClosesOn ?? null,
      racePackStartsOn: race.racePackStartsOn ?? null,
      racePackEndsOn: race.racePackEndsOn ?? null,
      phases: phases.map((p, i) => ({
        id: String(i),
        name: p.name,
        opensOn: p.opensOn,
        closesOn: p.closesOn ?? null,
        prices: [],
      })),
    }),
  );
  rows.forEach((row, i) => {
    for (const [key, message] of Object.entries(
      categoryRowProblems(
        {
          feeMin: row.feeMin ?? null,
          feeMax: row.feeMax ?? null,
          raceDate: row.raceDate,
          racePackStartsOn: row.racePackStartsOn,
          racePackEndsOn: row.racePackEndsOn,
        },
        { startDate: race.startDate ?? null, endDate: race.endDate ?? null },
      ),
    ))
      found[`categories.${i}.${key}`] = message;
  });
  const names = new Set(rows.map((r) => r.name.toLowerCase()));
  phases.forEach((phase, i) => {
    const priced = new Set<string>();
    (phase.prices ?? []).forEach((price, j) => {
      const name = price.category.toLowerCase();
      if (!names.has(name))
        found[`phases.${i}.prices.${j}.category`] = "No category in this race has this name";
      else if (priced.has(name))
        found[`phases.${i}.prices.${j}.category`] = "A category has two prices in this phase";
      priced.add(name);
    });
  });
  const problems = Object.entries(found).map(([path, message]) => ({ path, message }));
  return { race: problems.length === 0 ? race : null, problems };
}

/** The JSON Schema of the import file, for the AI agent that prepares it. */
export const importJsonSchema = () => ({
  ...z.toJSONSchema(ImportFile, { io: "input", unrepresentable: "any" }),
  title: "runify.icu race import file",
  description: "See docs/import/README.md. Leave a field out when the source does not say it.",
});

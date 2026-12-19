import type { EditionDetail } from "@runify/validation";
import { PUBLISH_LABELS } from "@/lib/format";
import type { EditionValues } from "./edition-values";

export type StepId =
  "basics" | "place" | "distances" | "registration" | "race-pack" | "banner" | "links" | "check";

export interface Step {
  id: StepId;
  label: string;
  /** Form fields on this step, to send a problem to the right place. */
  fields: (keyof EditionValues)[];
  filled: (values: EditionValues, edition: EditionDetail) => boolean;
}

export const STEPS: Step[] = [
  {
    id: "basics",
    label: "Basics",
    fields: ["title", "sport", "organizerName", "description", "sourceUrl"],
    filled: (v) => v.title.trim() !== "",
  },
  {
    id: "place",
    label: "Date and place",
    fields: [
      "startDate",
      "endDate",
      "expectedMonth",
      "timezone",
      "eventStatus",
      "country",
      "province",
      "city",
      "venue",
      "mapEmbedUrl",
    ],
    filled: (v) =>
      Boolean(
        v.startDate || v.expectedMonth || v.city || v.province || v.venue.trim() || v.mapEmbedUrl,
      ),
  },
  {
    id: "distances",
    label: "Distances",
    fields: [],
    filled: (_, edition) => edition.rows.length > 0,
  },
  {
    id: "registration",
    label: "Registration",
    fields: ["phases", "registrationOpensOn", "registrationClosesOn"],
    filled: (v) => Boolean(v.phases.length || v.registrationOpensOn || v.registrationClosesOn),
  },
  {
    id: "race-pack",
    label: "Race pack",
    fields: [
      "racePackStartsOn",
      "racePackEndsOn",
      "racePackVenue",
      "racePackProxy",
      "racePackInfo",
    ],
    filled: (v) =>
      Boolean(
        v.racePackStartsOn || v.racePackVenue.trim() || v.racePackProxy || v.racePackInfo.trim(),
      ),
  },
  {
    id: "banner",
    label: "Banner and photos",
    fields: ["banner"],
    filled: (v, edition) => v.banner !== null || edition.photos.length > 0,
  },
  {
    id: "links",
    label: "Links",
    fields: ["links"],
    filled: (v) => v.links.some((link) => link.url.trim()),
  },
  {
    id: "check",
    label: "Check and list",
    fields: [],
    filled: (_, edition) => edition.publishStatus === "published",
  },
];

export type StepState = "empty" | "filled" | "problem";

export const stepOfField = (path: string) =>
  STEPS.find((step) => (step.fields as string[]).includes(path.split(".")[0] as string));

export function stepState(
  step: Step,
  values: EditionValues,
  edition: EditionDetail,
  errors: Record<string, unknown>,
): StepState {
  if (Object.keys(errors).some((path) => errors[path] && stepOfField(path) === step))
    return "problem";
  return step.filled(values, edition) ? "filled" : "empty";
}

/** The state in words; the last step tells whether the race is listed. */
export const stateWords = (step: Step, state: StepState, edition: EditionDetail) =>
  step.id === "check"
    ? PUBLISH_LABELS[edition.publishStatus]
    : { empty: "Empty", filled: "Filled", problem: "Needs a fix" }[state];

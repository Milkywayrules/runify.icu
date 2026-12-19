import type { EditionDetail } from "@runify/validation";
import type { EditionValues } from "./edition-values";
import type { StepId } from "./steps";

export interface Missing {
  step: StepId;
  text: string;
}

/** What a runner would look for on the race page and not find. Nothing here stops listing. */
export function missingFor(v: EditionValues, edition: EditionDetail): Missing[] {
  const { rows } = edition;
  const drafts = rows.filter((row) => row.publishStatus === "draft").length;
  const found: (Missing | false)[] = [
    !v.description.trim() && { step: "basics", text: "A description" },
    !(v.dateMode === "month" ? v.expectedMonth : v.startDate) && {
      step: "place",
      text: "A date or a month",
    },
    !v.city && { step: "place", text: "The city" },
    !v.venue.trim() && { step: "place", text: "The venue" },
    rows.length === 0 && { step: "distances", text: "Distances. Runners save a distance" },
    drafts > 0 && {
      step: "distances",
      text:
        drafts === 1
          ? "1 distance is still a draft, so runners cannot save it"
          : `${drafts} distances are still drafts, so runners cannot save them`,
    },
    rows.some((row) => !row.distanceMeters) && {
      step: "distances",
      text: "The length of every distance",
    },
    rows.some((row) => row.feeMin === null && row.feeMax === null) && {
      step: v.phases.length > 0 ? "registration" : "distances",
      text: "A price for every distance",
    },
    v.phases.length === 0 &&
      !v.registrationOpensOn &&
      !v.registrationClosesOn && { step: "registration", text: "Registration dates" },
    !v.racePackStartsOn &&
      !rows.some((row) => row.racePackStartsOn) && {
        step: "race-pack",
        text: "Race pack dates",
      },
  ];
  return found.filter((item) => item !== false);
}

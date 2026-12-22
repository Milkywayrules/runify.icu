import type { CategoryRow, EditionDetail } from "@runify/validation";
import { moneyRange } from "@/lib/money";
import { currentPhase, phasesFor, registrationNote } from "../registration";

type Race = Pick<
  EditionDetail,
  | "phases"
  | "eventStatus"
  | "startDate"
  | "endDate"
  | "registrationOpensOn"
  | "registrationClosesOn"
>;

/** What this category costs today, or its lowest to highest fee when nothing is on sale. */
export function priceNow(
  race: Race,
  row: Pick<CategoryRow, "id" | "feeMin" | "feeMax" | "currency">,
  today: string,
) {
  const phase =
    race.eventStatus !== "cancelled" && currentPhase(phasesFor(race.phases, row.id), today);
  const offer = phase ? phase.prices.find((price) => price.categoryRowId === row.id) : undefined;
  const fee = offer?.fee ?? null;
  return moneyRange(fee === null ? [row.feeMin, row.feeMax] : [fee], row.currency);
}

/** Registration of one category: only the phases that sell it count. */
export function saleNote(race: Race, rowId: string, today: string) {
  const phases = phasesFor(race.phases, rowId);
  if (race.phases.length > 0 && phases.length === 0) return null;
  return registrationNote({ ...race, phases }, today);
}

import type { EventStatus, Phase } from "@runify/validation";
import { jakartaToday } from "@/lib/today";
import { CLOSING_SOON_DAYS, daysUntil, nearDate } from "./dates";

interface Race {
  registrationOpensOn: string | null;
  registrationClosesOn: string | null;
  eventStatus: EventStatus;
  startDate: string | null;
  endDate: string | null;
  phases: Pick<Phase, "name" | "opensOn" | "closesOn">[];
}
export interface RegistrationNote {
  text: string;
  /** `coming` also when only the closing date is known. */
  state: "open" | "coming" | "closed";
  /** Closes within two weeks. */
  soon: boolean;
}

export const isOpen = (
  window: { opensOn: string | null; closesOn: string | null },
  today = jakartaToday(),
) => window.opensOn !== null && window.opensOn <= today && (window.closesOn ?? today) >= today;

/** The phase on sale today: of two at once, the one that closes first. */
export function currentPhase<P extends Pick<Phase, "opensOn" | "closesOn">>(
  phases: P[],
  today = jakartaToday(),
): P | undefined {
  const last = "9999-12-31";
  return phases
    .filter((phase) => isOpen(phase, today))
    .sort((a, b) => (a.closesOn ?? last).localeCompare(b.closesOn ?? last))[0];
}

/** Registration in words. Null when nothing is known, or when it no longer matters. */
export function registrationNote(race: Race, today = jakartaToday()): RegistrationNote | null {
  if (race.eventStatus === "cancelled") return null;
  const lastDay = race.endDate ?? race.startDate;
  const { registrationOpensOn: opens, registrationClosesOn: closes } = race;
  if (!opens && !closes && race.phases.length === 0) return null;
  const closed: RegistrationNote = { text: "Registration closed", state: "closed", soon: false };
  if (lastDay && lastDay < today) return closed;

  const named = race.phases.length > 0;
  const windows = named
    ? race.phases
    : [{ name: "Registration", opensOn: opens, closesOn: closes }];
  const open = named
    ? currentPhase(race.phases, today)
    : windows.find((window) => isOpen(window, today));
  if (open) {
    if (!open.closesOn) return { text: `${open.name} open`, state: "open", soon: false };
    const left = daysUntil(open.closesOn, today);
    const until = left === 0 ? "closes today" : left === 1 ? "closes tomorrow" : null;
    return {
      text: `${open.name} ${until ?? `open until ${nearDate(open.closesOn, today)}`}`,
      state: "open",
      soon: left <= CLOSING_SOON_DAYS,
    };
  }
  if (!named && !opens && closes && closes >= today)
    return {
      text: `Registration closes ${nearDate(closes, today)}`,
      state: "coming",
      soon: daysUntil(closes, today) <= CLOSING_SOON_DAYS,
    };
  const next = windows
    .filter((window) => window.opensOn && window.opensOn > today)
    .sort((a, b) => (a.opensOn as string).localeCompare(b.opensOn as string))[0];
  if (!next) return closed;
  const when = daysUntil(next.opensOn as string, today);
  return {
    text: `${next.name} opens ${when === 1 ? "tomorrow" : nearDate(next.opensOn as string, today)}`,
    state: "coming",
    soon: false,
  };
}

/** Phases that sell this category. A phase without any prices sells them all. */
export const phasesFor = (phases: Phase[], categoryRowId: string) =>
  phases.filter(
    (phase) =>
      phase.prices.length === 0 || phase.prices.some((p) => p.categoryRowId === categoryRowId),
  );

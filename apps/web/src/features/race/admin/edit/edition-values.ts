import {
  type Banner,
  CreateEdition,
  type Edition,
  type EventStatus,
  editionProblems,
  MapEmbedUrl,
  type Phase,
  type RaceLink,
  type RacePackProxy,
  type Sport,
  type UpdateEdition,
} from "@runify/validation";
import type { z } from "zod";
import { fieldErrors } from "../field-errors";

export interface PriceValue {
  fee: number | string;
  quota: number | string;
}
export interface PhaseValue {
  id: string;
  name: string;
  opensOn: string | null;
  closesOn: string | null;
  /** By category id. */
  prices: Record<string, PriceValue>;
}
export interface EditionValues {
  title: string;
  sport: Sport;
  /** A race has either a date or only a month; the other one stays in the form, unsent. */
  dateMode: "date" | "month";
  startDate: string | null;
  endDate: string | null;
  expectedMonth: string | null;
  timezone: string;
  venue: string;
  city: string;
  province: string;
  country: string;
  organizerName: string;
  description: string;
  registrationOpensOn: string | null;
  registrationClosesOn: string | null;
  phases: PhaseValue[];
  racePackStartsOn: string | null;
  racePackEndsOn: string | null;
  racePackVenue: string;
  racePackProxy: RacePackProxy | null;
  racePackInfo: string;
  banner: Banner | null;
  mapEmbedUrl: string;
  eventStatus: EventStatus;
  links: RaceLink[];
  sourceUrl: string;
}

export type EditionPayload = Required<
  Omit<z.input<typeof UpdateEdition>, "registrationOpensOn" | "registrationClosesOn">
> &
  Pick<z.input<typeof UpdateEdition>, "registrationOpensOn" | "registrationClosesOn">;

const phaseToValues = (phase: Phase): PhaseValue => ({
  ...phase,
  prices: Object.fromEntries(
    phase.prices.map((p) => [p.categoryRowId, { fee: p.fee ?? "", quota: p.quota ?? "" }]),
  ),
});

export const editionToValues = (e: Edition): EditionValues => ({
  title: e.title,
  sport: e.sport,
  dateMode: e.expectedMonth && !e.startDate ? "month" : "date",
  startDate: e.startDate,
  endDate: e.endDate,
  expectedMonth: e.expectedMonth,
  timezone: e.timezone,
  venue: e.venue ?? "",
  city: e.city ?? "",
  province: e.province ?? "",
  country: e.country,
  organizerName: e.organizerName ?? "",
  description: e.description ?? "",
  registrationOpensOn: e.registrationOpensOn,
  registrationClosesOn: e.registrationClosesOn,
  phases: e.phases.map(phaseToValues),
  racePackStartsOn: e.racePackStartsOn,
  racePackEndsOn: e.racePackEndsOn,
  racePackVenue: e.racePackVenue ?? "",
  racePackProxy: e.racePackProxy,
  racePackInfo: e.racePackInfo ?? "",
  banner: e.banner,
  mapEmbedUrl: e.mapEmbedUrl ?? "",
  eventStatus: e.eventStatus,
  links: e.links,
  sourceUrl: e.sourceUrl ?? "",
});

const text = (value: string) => value.trim() || null;
const amount = (value: number | string | undefined) =>
  value === "" || value === undefined ? null : Number(value);

/** Sorted by category, so the same prices always look the same. */
const phasePrices = (prices: PhaseValue["prices"]) =>
  Object.keys(prices)
    .sort()
    .map((categoryRowId) => ({
      categoryRowId,
      fee: amount(prices[categoryRowId]?.fee),
      quota: amount(prices[categoryRowId]?.quota),
    }))
    .filter((price) => price.fee !== null || price.quota !== null);

function mapAddress(value: string) {
  const parsed = MapEmbedUrl.safeParse(value);
  return parsed.success ? parsed.data : value;
}

/** What the form means in contract terms, right or wrong. */
export const editionPayload = (v: EditionValues): EditionPayload => ({
  title: v.title.trim(),
  sport: v.sport,
  startDate: v.dateMode === "date" ? v.startDate || null : null,
  endDate: v.dateMode === "date" ? v.endDate || null : null,
  expectedMonth:
    v.dateMode === "month" || (!v.startDate && !v.endDate) ? v.expectedMonth || null : null,
  timezone: v.timezone,
  venue: text(v.venue),
  city: text(v.city),
  province: text(v.province),
  country: v.country,
  organizerName: text(v.organizerName),
  description: text(v.description),
  // The server works these out when there are phases.
  ...(v.phases.length === 0 && {
    registrationOpensOn: v.registrationOpensOn || null,
    registrationClosesOn: v.registrationClosesOn || null,
  }),
  phases: v.phases.map((phase) => ({
    id: phase.id,
    name: phase.name.trim(),
    opensOn: phase.opensOn ?? "",
    closesOn: phase.closesOn || null,
    prices: phasePrices(phase.prices),
  })),
  racePackStartsOn: v.racePackStartsOn || null,
  racePackEndsOn: v.racePackEndsOn || null,
  racePackVenue: text(v.racePackVenue),
  racePackProxy: v.racePackProxy,
  racePackInfo: text(v.racePackInfo),
  banner: v.banner,
  mapEmbedUrl: mapAddress(v.mapEmbedUrl),
  eventStatus: v.eventStatus,
  links: v.links.map((link) => ({ ...link, label: link.label.trim(), url: link.url.trim() })),
  sourceUrl: text(v.sourceUrl),
});

export const payloadProblems = (p: EditionPayload) =>
  editionProblems({
    ...p,
    registrationOpensOn: p.registrationOpensOn ?? null,
    registrationClosesOn: p.registrationClosesOn ?? null,
  });

/** Messages by form path; a price is addressed by its category, not by its place in the list. */
export function validateEdition(values: EditionValues): Record<string, string> {
  const payload = editionPayload(values);
  const parsed = CreateEdition.safeParse(payload);
  const found = {
    ...payloadProblems(payload),
    ...(parsed.success ? {} : fieldErrors(parsed.error)),
  };
  return Object.fromEntries(
    Object.entries(found).map(([path, message]) => {
      const price = /^phases\.(\d+)\.prices\.(\d+)\.(\w+)$/.exec(path);
      if (price) {
        const row = payload.phases[Number(price[1])]?.prices[Number(price[2])]?.categoryRowId;
        return [`phases.${price[1]}.prices.${row}.${price[3]}`, message];
      }
      return [path, path.endsWith(".opensOn") ? "Pick the opening date" : message];
    }),
  );
}

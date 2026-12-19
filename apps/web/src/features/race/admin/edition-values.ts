import {
  CreateEdition,
  type Edition,
  type EventStatus,
  editionProblems,
  type RaceLink,
  type RacePackProxy,
  type Sport,
} from "@runify/validation";
import type { z } from "zod";
import { fieldErrors } from "./field-errors";

export interface EditionValues {
  title: string;
  sport: Sport;
  startDate: string | null;
  endDate: string | null;
  timezone: string;
  venue: string;
  city: string;
  province: string;
  country: string;
  organizerName: string;
  description: string;
  registrationOpensOn: string | null;
  registrationClosesOn: string | null;
  racePackStartsOn: string | null;
  racePackEndsOn: string | null;
  racePackVenue: string;
  racePackProxy: RacePackProxy | null;
  racePackInfo: string;
  eventStatus: EventStatus;
  links: RaceLink[];
}

export type EditionPayload = z.input<typeof CreateEdition>;

export const emptyEdition: EditionValues = {
  title: "",
  sport: "running",
  startDate: null,
  endDate: null,
  timezone: "Asia/Jakarta",
  venue: "",
  city: "",
  province: "",
  country: "ID",
  organizerName: "",
  description: "",
  registrationOpensOn: null,
  registrationClosesOn: null,
  racePackStartsOn: null,
  racePackEndsOn: null,
  racePackVenue: "",
  racePackProxy: null,
  racePackInfo: "",
  eventStatus: "scheduled",
  links: [],
};

export const editionToValues = (e: Edition): EditionValues => ({
  title: e.title,
  sport: e.sport,
  startDate: e.startDate,
  endDate: e.endDate,
  timezone: e.timezone,
  venue: e.venue ?? "",
  city: e.city ?? "",
  province: e.province ?? "",
  country: e.country,
  organizerName: e.organizerName ?? "",
  description: e.description ?? "",
  registrationOpensOn: e.registrationOpensOn,
  registrationClosesOn: e.registrationClosesOn,
  racePackStartsOn: e.racePackStartsOn,
  racePackEndsOn: e.racePackEndsOn,
  racePackVenue: e.racePackVenue ?? "",
  racePackProxy: e.racePackProxy,
  racePackInfo: e.racePackInfo ?? "",
  eventStatus: e.eventStatus,
  links: e.links,
});

const text = (value: string) => value.trim() || null;

export const editionPayload = (v: EditionValues): EditionPayload => ({
  title: v.title.trim(),
  sport: v.sport,
  startDate: v.startDate || null,
  endDate: v.endDate || null,
  timezone: v.timezone,
  venue: text(v.venue),
  city: text(v.city),
  province: text(v.province),
  country: v.country.trim().toUpperCase(),
  organizerName: text(v.organizerName),
  description: text(v.description),
  registrationOpensOn: v.registrationOpensOn || null,
  registrationClosesOn: v.registrationClosesOn || null,
  racePackStartsOn: v.racePackStartsOn || null,
  racePackEndsOn: v.racePackEndsOn || null,
  racePackVenue: text(v.racePackVenue),
  racePackProxy: v.racePackProxy,
  racePackInfo: text(v.racePackInfo),
  eventStatus: v.eventStatus,
  links: v.links.map((link) => ({ ...link, label: link.label.trim(), url: link.url.trim() })),
});

export function validateEdition(values: EditionValues): Record<string, string> {
  const payload = editionPayload(values);
  const parsed = CreateEdition.safeParse(payload);
  const problems = editionProblems({
    startDate: payload.startDate ?? null,
    endDate: payload.endDate ?? null,
    registrationOpensOn: payload.registrationOpensOn ?? null,
    registrationClosesOn: payload.registrationClosesOn ?? null,
    racePackStartsOn: payload.racePackStartsOn ?? null,
    racePackEndsOn: payload.racePackEndsOn ?? null,
  });
  return { ...problems, ...(parsed.success ? {} : fieldErrors(parsed.error)) };
}

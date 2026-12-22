import { categoryRow, eventEdition } from "@runify/db";
import type { CategoryRow, Edition } from "@runify/validation";
import { and, eq, isNull, sql } from "drizzle-orm";

export type EditionRecord = typeof eventEdition.$inferSelect;
export type RowRecord = typeof categoryRow.$inferSelect;

/** `forAdmin` adds what the public must not see. */
export const toEdition = (e: EditionRecord, forAdmin = false): Edition => ({
  id: e.id,
  slug: e.slug,
  title: e.title,
  sport: e.sport,
  startDate: e.startDate,
  endDate: e.endDate,
  expectedMonth: e.expectedMonth,
  timezone: e.timezone,
  venue: e.venue,
  city: e.city,
  province: e.province,
  country: e.country,
  organizerName: e.organizerName,
  description: e.description,
  registrationOpensOn: e.registrationOpensOn,
  registrationClosesOn: e.registrationClosesOn,
  racePackStartsOn: e.racePackStartsOn,
  racePackEndsOn: e.racePackEndsOn,
  racePackVenue: e.racePackVenue,
  racePackProxy: e.racePackProxy,
  racePackInfo: e.racePackInfo,
  phases: e.phases,
  banner: e.banner,
  mapEmbedUrl: e.mapEmbedUrl,
  eventStatus: e.eventStatus,
  links: e.links,
  sourceUrl: forAdmin ? e.sourceUrl : null,
  publishStatus: e.publishStatus,
  updatedAt: e.updatedAt.toISOString(),
  checkedAt: e.checkedAt?.toISOString() ?? null,
});

export const toCategoryRow = (r: RowRecord): CategoryRow => ({
  id: r.id,
  editionId: r.editionId,
  name: r.name,
  distanceMeters: r.distanceMeters,
  legs: r.legs,
  feeMin: r.feeMin,
  feeMax: r.feeMax,
  currency: r.currency,
  raceDate: r.raceDate,
  startTime: r.startTime,
  cutoffMinutes: r.cutoffMinutes,
  description: r.description,
  benefits: r.benefits,
  links: r.links,
  racePackStartsOn: r.racePackStartsOn,
  racePackEndsOn: r.racePackEndsOn,
  publishStatus: r.publishStatus,
});

/** Visible on the public catalog: published and not soft-deleted. */
export const publicEdition = and(
  eq(eventEdition.publishStatus, "published"),
  isNull(eventEdition.deletedAt),
);
export const publicRow = and(
  eq(categoryRow.publishStatus, "published"),
  isNull(categoryRow.deletedAt),
);

/** First and last possible day of a race; a race with only a month spans that month. */
const expectedFrom = sql`(${eventEdition.expectedMonth} || '-01')::date`;
export const expectedTo = sql`(${expectedFrom} + interval '1 month' - interval '1 day')::date`;
export const firstDay = sql`coalesce(${eventEdition.startDate}, ${expectedFrom})`;
export const lastDay = sql`coalesce(${eventEdition.endDate}, ${eventEdition.startDate}, ${expectedTo})`;

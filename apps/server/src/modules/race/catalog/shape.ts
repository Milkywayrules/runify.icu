import { categoryRow, eventEdition } from "@runify/db";
import type { CategoryRow, Edition, EditionDetail } from "@runify/validation";
import { and, eq, isNull } from "drizzle-orm";

export type EditionRecord = typeof eventEdition.$inferSelect;
export type RowRecord = typeof categoryRow.$inferSelect;

export const toEdition = (e: EditionRecord): Edition => ({
  id: e.id,
  slug: e.slug,
  title: e.title,
  sport: e.sport,
  startDate: e.startDate,
  endDate: e.endDate,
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
  eventStatus: e.eventStatus,
  links: e.links,
  publishStatus: e.publishStatus,
  updatedAt: e.updatedAt.toISOString(),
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
  startTime: r.startTime,
  cutoffMinutes: r.cutoffMinutes,
  description: r.description,
  benefits: r.benefits,
  links: r.links,
  publishStatus: r.publishStatus,
});

export const toDetail = (e: EditionRecord, rows: RowRecord[]): EditionDetail => ({
  ...toEdition(e),
  rows: rows.map(toCategoryRow),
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
